package com.ecommerce.application.service;

import com.ecommerce.infrastructure.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Releases the stock held by orders that were never paid. Each order is handled in its own
 * transaction, so one failure does not stop the others. Safe to run on several instances:
 * the order row is locked and rechecked.
 */
@Component
public class OrderExpiryJob {

    private static final Logger log = LoggerFactory.getLogger(OrderExpiryJob.class);
    private static final int BATCH = 100;

    private final OrderRepository orderRepository;
    private final OrderService orderService;
    private final Duration paymentWindow;

    public OrderExpiryJob(OrderRepository orderRepository, OrderService orderService,
            @Value("${app.orders.payment-window:30m}") Duration paymentWindow) {
        this.orderRepository = orderRepository;
        this.orderService = orderService;
        this.paymentWindow = paymentWindow;
    }

    @Scheduled(fixedDelayString = "${app.orders.expiry-check:60s}", initialDelayString = "${app.orders.expiry-check:60s}")
    public void run() {
        expireUnpaidOrders();
    }

    /** @return how many orders were cancelled */
    public int expireUnpaidOrders() {
        LocalDateTime cutoff = LocalDateTime.now().minus(paymentWindow);
        int expired = 0;
        for (UUID id : orderRepository.findUnpaidIdsCreatedBefore(cutoff, PageRequest.of(0, BATCH))) {
            try {
                if (orderService.expireUnpaidOrder(id, cutoff)) {
                    expired++;
                }
            } catch (RuntimeException e) {
                log.warn("Could not expire order {}", id, e);
            }
        }
        if (expired > 0) {
            log.info("Expired {} unpaid orders", expired);
        }
        return expired;
    }
}
