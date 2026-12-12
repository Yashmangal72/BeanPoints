package com.beanpoints.controller;

import com.beanpoints.dto.PageResponse;
import com.beanpoints.dto.PointTransactionResponse;
import com.beanpoints.service.PointTransactionService;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/members/{memberId}/transactions")
public class TransactionController {

    private final PointTransactionService pointTransactionService;

    public TransactionController(
            PointTransactionService pointTransactionService
    ) {
        this.pointTransactionService = pointTransactionService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<PointTransactionResponse>>
    getMemberTransactions(
            @PathVariable Long memberId,
            @PageableDefault(
                    size = 10,
                    sort = "createdAt",
                    direction = Sort.Direction.DESC
            )
            Pageable pageable
    ) {
        return ResponseEntity.ok(
                pointTransactionService.getMemberTransactions(
                        memberId,
                        pageable
                )
        );
    }
}