package com.beanpoints.controller;

import com.beanpoints.dto.PageResponse;
import com.beanpoints.dto.TransactionListItemResponse;
import com.beanpoints.service.PointTransactionService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/transactions")
public class TransactionListController {

    private final PointTransactionService pointTransactionService;

    public TransactionListController(
            PointTransactionService pointTransactionService
    ) {
        this.pointTransactionService = pointTransactionService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<TransactionListItemResponse>> getTransactions(
            @RequestParam(defaultValue = "ALL") String kind,
            @RequestParam(required = false) String search,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                pointTransactionService.getTransactions(
                        kind,
                        search,
                        from,
                        to,
                        page,
                        size
                )
        );
    }
}