package com.beanpoints.repository;

import com.beanpoints.entity.PointLot;
import com.beanpoints.entity.Purchase;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class PurchaseVoidRepository {

    @PersistenceContext
    private EntityManager entityManager;

    /** Plain read, no lock: for the preview, which changes nothing. */
    public Optional<Purchase> findPurchase(Long purchaseId) {
        return Optional.ofNullable(entityManager.find(Purchase.class, purchaseId));
    }

    /** Plain read, no lock: the lot this purchase created (none when it earned 0 points). */
    public Optional<PointLot> findLot(Long purchaseId) {
        return entityManager.createQuery("""
                SELECT lot FROM PointLot lot
                WHERE lot.purchase.id = :purchaseId
                """, PointLot.class)
                .setParameter("purchaseId", purchaseId)
                .getResultList()
                .stream()
                .findFirst();
    }

    /** Loads the purchase and locks its row, so two voids cannot run at once. */
    public Optional<Purchase> findPurchaseForUpdate(Long purchaseId) {
        return Optional.ofNullable(
                entityManager.find(
                        Purchase.class,
                        purchaseId,
                        LockModeType.PESSIMISTIC_WRITE
                )
        );
    }

    /** The point lot this purchase created, locked for the actual void. */
    public Optional<PointLot> findLotForUpdate(Long purchaseId) {
        List<PointLot> lots = entityManager.createQuery("""
                SELECT lot FROM PointLot lot
                WHERE lot.purchase.id = :purchaseId
                """, PointLot.class)
                .setParameter("purchaseId", purchaseId)
                .setLockMode(LockModeType.PESSIMISTIC_WRITE)
                .getResultList();

        return lots.stream().findFirst();
    }
}