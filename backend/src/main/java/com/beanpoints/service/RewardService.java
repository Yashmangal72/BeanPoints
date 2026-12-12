package com.beanpoints.service;

import com.beanpoints.dto.CreateRewardRequest;
import com.beanpoints.dto.RewardResponse;
import com.beanpoints.dto.UpdateRewardRequest;
import com.beanpoints.entity.Reward;
import com.beanpoints.exception.BusinessRuleException;
import com.beanpoints.exception.DuplicateResourceException;
import com.beanpoints.exception.ResourceNotFoundException;
import com.beanpoints.repository.RedemptionRepository;
import com.beanpoints.repository.RewardRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class RewardService {

    private final RewardRepository rewardRepository;
    private final RedemptionRepository redemptionRepository;

    public RewardService(
            RewardRepository rewardRepository,
            RedemptionRepository redemptionRepository
    ) {
        this.rewardRepository = rewardRepository;
        this.redemptionRepository = redemptionRepository;
    }

    @Transactional(readOnly = true)
    public List<RewardResponse> getAllRewards() {
        return rewardRepository.findAllByOrderByPointsCostAscIdAsc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public RewardResponse getRewardById(Long id) {
        return toResponse(findReward(id));
    }

    @Transactional
    public RewardResponse createReward(CreateRewardRequest request) {
        String name = request.name().trim();

        if (rewardRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException(
                    "A reward with this name already exists"
            );
        }

        Reward reward = new Reward(
                name,
                blankToNull(request.description()),
                request.pointsCost(),
                blankToNull(request.imageUrl())
        );

        return toResponse(rewardRepository.save(reward));
    }

    @Transactional
    public RewardResponse updateReward(
            Long id,
            UpdateRewardRequest request
    ) {
        Reward reward = findReward(id);
        String name = request.name().trim();

        if (rewardRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException(
                    "A reward with this name already exists"
            );
        }

        reward.update(
                name,
                blankToNull(request.description()),
                request.pointsCost(),
                blankToNull(request.imageUrl()),
                request.active()
        );

        return toResponse(reward);
    }

    /**
     * A reward that was never redeemed can be removed completely.
     * One that was redeemed is part of the history of real members, so it
     * stays; staff should mark it inactive instead (it then disappears
     * from redeeming but the history keeps its name).
     */
    @Transactional
    public void deleteReward(Long id) {
        Reward reward = findReward(id);

        long redeemed = redemptionRepository.countByReward_Id(id);

        if (redeemed > 0) {
            throw new BusinessRuleException(
                    "This reward was redeemed " + redeemed
                            + (redeemed == 1 ? " time" : " times")
                            + " and cannot be deleted. Mark it inactive instead."
            );
        }

        rewardRepository.delete(reward);
    }

    private Reward findReward(Long id) {
        return rewardRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Reward not found with id: " + id
                        )
                );
    }

    private String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    private RewardResponse toResponse(Reward reward) {
        return new RewardResponse(
                reward.getId(),
                reward.getName(),
                reward.getDescription(),
                reward.getPointsCost(),
                reward.getImageUrl(),
                reward.isActive(),
                reward.getCreatedAt()
        );
    }
}