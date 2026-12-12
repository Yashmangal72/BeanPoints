package com.beanpoints.controller;

import com.beanpoints.dto.CreateRewardRequest;
import com.beanpoints.dto.RewardResponse;
import com.beanpoints.dto.UpdateRewardRequest;
import com.beanpoints.service.RewardService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/rewards")
public class RewardController {

    private final RewardService rewardService;

    public RewardController(RewardService rewardService) {
        this.rewardService = rewardService;
    }

    @GetMapping
    public ResponseEntity<List<RewardResponse>> getAllRewards() {
        return ResponseEntity.ok(rewardService.getAllRewards());
    }

    @GetMapping("/{id}")
    public ResponseEntity<RewardResponse> getReward(@PathVariable Long id) {
        return ResponseEntity.ok(rewardService.getRewardById(id));
    }

    @PostMapping
    public ResponseEntity<RewardResponse> createReward(
            @Valid @RequestBody CreateRewardRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(rewardService.createReward(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RewardResponse> updateReward(
            @PathVariable Long id,
            @Valid @RequestBody UpdateRewardRequest request
    ) {
        return ResponseEntity.ok(rewardService.updateReward(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReward(@PathVariable Long id) {
        rewardService.deleteReward(id);
        return ResponseEntity.noContent().build();
    }
}