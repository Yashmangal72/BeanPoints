package com.beanpoints.service;

import com.beanpoints.dto.PageResponse;
import com.beanpoints.dto.PointTransactionResponse;
import com.beanpoints.dto.TransactionListItemResponse;
import com.beanpoints.entity.PointTransaction;
import com.beanpoints.entity.PointTransactionType;
import com.beanpoints.exception.ResourceNotFoundException;
import com.beanpoints.repository.MemberRepository;
import com.beanpoints.repository.PointTransactionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
public class PointTransactionService {

    private static final int MAX_PAGE_SIZE = 50;
    private static final LocalDateTime EARLIEST = LocalDateTime.of(1970, 1, 1, 0, 0);
    private static final LocalDateTime LATEST = LocalDateTime.of(9999, 1, 1, 0, 0);

    private final MemberRepository memberRepository;
    private final PointTransactionRepository pointTransactionRepository;

    public PointTransactionService(
            MemberRepository memberRepository,
            PointTransactionRepository pointTransactionRepository
    ) {
        this.memberRepository = memberRepository;
        this.pointTransactionRepository = pointTransactionRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<PointTransactionResponse> getMemberTransactions(
            Long memberId,
            Pageable pageable
    ) {
        if (!memberRepository.existsById(memberId)) {
            throw new ResourceNotFoundException(
                    "Member not found with id: " + memberId
            );
        }

        Page<PointTransactionResponse> transactions =
                pointTransactionRepository
                        .findByMember_IdOrderByCreatedAtDesc(
                                memberId,
                                pageable
                        )
                        .map(this::toResponse);

        return PageResponse.from(transactions);
    }

    @Transactional(readOnly = true)
    public PageResponse<TransactionListItemResponse> getTransactions(
            String kind,
            String search,
            LocalDate from,
            LocalDate to,
            int page,
            int size
    ) {
        String key = kind == null ? "ALL" : kind.trim().toUpperCase();

        boolean allTypes = true;
        PointTransactionType type = PointTransactionType.EARNED;
        int descriptionMode = 0;

        switch (key) {
            case "PURCHASE" -> {
                allTypes = false;
                descriptionMode = 2;
            }
            case "WELCOME" -> {
                allTypes = false;
                descriptionMode = 1;
            }
            case "REDEMPTION" -> {
                allTypes = false;
                type = PointTransactionType.REDEEMED;
            }
            case "EXPIRED" -> {
                allTypes = false;
                type = PointTransactionType.EXPIRED;
            }
            case "ADJUSTMENT" -> {
                allTypes = false;
                type = PointTransactionType.ADJUSTED;
            }
            default -> {
            }
        }

        String query = search == null ? "" : search.trim();
        LocalDateTime start = from == null ? EARLIEST : from.atStartOfDay();
        LocalDateTime end = to == null ? LATEST : to.plusDays(1).atStartOfDay();

        int safeSize = size < 1 ? 10 : Math.min(size, MAX_PAGE_SIZE);

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                safeSize,
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );

        return PageResponse.from(
                pointTransactionRepository
                        .searchLedger(
                                allTypes,
                                type,
                                descriptionMode,
                                query,
                                start,
                                end,
                                pageable
                        )
                        .map(this::toListItem)
        );
    }

    private TransactionListItemResponse toListItem(
            PointTransaction transaction
    ) {
        return new TransactionListItemResponse(
                transaction.getId(),
                transaction.getMember().getId(),
                transaction.getMember().getFullName(),
                transaction.getType(),
                transaction.getPointsDelta(),
                transaction.getDescription(),
                transaction.getCreatedAt()
        );
    }

    private PointTransactionResponse toResponse(
            PointTransaction transaction
    ) {
        return new PointTransactionResponse(
                transaction.getId(),
                transaction.getMember().getId(),
                transaction.getPurchase() == null
                        ? null
                        : transaction.getPurchase().getId(),
                transaction.getRedemption() == null
                        ? null
                        : transaction.getRedemption().getId(),
                transaction.getType(),
                transaction.getPointsDelta(),
                transaction.getDescription(),
                transaction.getCreatedAt()
        );
    }
}