package com.ecommerce;

import com.ecommerce.application.dto.common.AddressDto;
import com.ecommerce.application.dto.order.CreateOrderRequest;
import com.ecommerce.application.dto.order.OrderDto;
import com.ecommerce.application.dto.payment.PayOrderRequest;
import com.ecommerce.application.dto.payment.PaymentDto;
import com.ecommerce.application.service.OrderExpiryJob;
import com.ecommerce.application.service.OrderService;
import com.ecommerce.application.service.PaymentService;
import com.ecommerce.domain.order.OrderStatus;
import com.ecommerce.domain.payment.PaymentMethod;
import com.ecommerce.domain.product.Product;
import com.ecommerce.domain.product.ProductStatus;
import com.ecommerce.domain.promotion.Discount;
import com.ecommerce.domain.promotion.DiscountType;
import com.ecommerce.domain.user.Role;
import com.ecommerce.domain.user.User;
import com.ecommerce.infrastructure.repository.DiscountRepository;
import com.ecommerce.infrastructure.repository.OrderRepository;
import com.ecommerce.infrastructure.repository.ProductRepository;
import com.ecommerce.infrastructure.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.function.IntFunction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * What the money rules promise under real concurrency: row locks on real PostgreSQL, the migrated
 * schema, and many threads released at the same moment.
 */
@SpringBootTest(properties = { "app.orders.expiry-check=1h", "app.orders.payment-window=30m" })
@ActiveProfiles("test")
@Testcontainers(disabledWithoutDocker = true)
class OrderConcurrencyTest {

    private static final int THREADS = 8;

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.jpa.database-platform", () -> "org.hibernate.dialect.PostgreSQLDialect");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("spring.datasource.hikari.maximum-pool-size", () -> "20");
    }

    @Autowired
    private OrderService orders;
    @Autowired
    private PaymentService payments;
    @Autowired
    private OrderExpiryJob expiry;
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private DiscountRepository discountRepository;
    @Autowired
    private JdbcTemplate jdbc;

    @Test
    @DisplayName("Eight shoppers, one unit: exactly one order, and the unit is reserved once")
    void lastUnitIsSoldOnce() throws Exception {
        Product product = product(1);
        List<User> shoppers = users(THREADS);

        Outcome<OrderDto> outcome = race(i -> () -> orders.createOrder(shoppers.get(i), request(null, product)));

        assertThat(outcome.successes()).hasSize(1);
        assertThat(outcome.failures()).hasSize(THREADS - 1)
                .allSatisfy(e -> assertThat(e).hasMessageContaining(product.getSku()));
        assertThat(reload(product).getReservedQuantity()).isEqualTo(1);
    }

    @Test
    @DisplayName("Orders for the same two products in opposite order do not deadlock")
    void oppositeOrderDoesNotDeadlock() throws Exception {
        Product first = product(100);
        Product second = product(100);
        List<User> shoppers = users(THREADS);

        Outcome<OrderDto> outcome = race(i -> () -> orders.createOrder(shoppers.get(i),
                i % 2 == 0 ? request(null, first, second) : request(null, second, first)));

        assertThat(outcome.failures()).isEmpty();
        assertThat(reload(first).getReservedQuantity()).isEqualTo(THREADS);
        assertThat(reload(second).getReservedQuantity()).isEqualTo(THREADS);
    }

    @Test
    @DisplayName("A discount code with one use left is given out once")
    void lastDiscountUseIsGivenOnce() throws Exception {
        Product product = product(100);
        List<User> shoppers = users(THREADS);
        Discount discount = new Discount();
        discount.setCode("ONCE-" + shortId());
        discount.setType(DiscountType.PERCENTAGE);
        discount.setValue(new BigDecimal("10"));
        discount.setUsageLimit(1);
        discountRepository.save(discount);

        Outcome<OrderDto> outcome = race(i -> () -> orders.createOrder(shoppers.get(i),
                request(discount.getCode(), product)));

        assertThat(outcome.successes()).hasSize(1);
        // The refused orders reserved nothing.
        assertThat(reload(product).getReservedQuantity()).isEqualTo(1);
    }

    @Test
    @DisplayName("Paying one order from many tabs charges it once")
    void parallelPaymentsChargeOnce() throws Exception {
        Product product = product(5);
        User shopper = users(1).get(0);
        UUID orderId = UUID.fromString(orders.createOrder(shopper, request(null, product)).getId());

        Outcome<PaymentDto> outcome = race(i -> () -> payments.pay(orderId, shopper,
                new PayOrderRequest(PaymentMethod.CREDIT_CARD, "tok_visa")));

        assertThat(outcome.failures()).isEmpty();
        assertThat(outcome.successes()).extracting(PaymentDto::transactionId)
                .containsOnly(outcome.successes().get(0).transactionId());
        assertThat(reload(product).getStockQuantity()).isEqualTo(4);
        assertThat(reload(product).getReservedQuantity()).isZero();
    }

    @Test
    @DisplayName("One Idempotency-Key creates one order, even when requests arrive together")
    void idempotentCheckout() throws Exception {
        Product product = product(10);
        User shopper = users(1).get(0);
        String key = UUID.randomUUID().toString();

        OrderDto first = orders.createOrder(shopper, request(null, product), key);
        OrderDto again = orders.createOrder(shopper, request(null, product), key);

        assertThat(again.getId()).isEqualTo(first.getId());
        assertThat(reload(product).getReservedQuantity()).isEqualTo(1);
        assertThatThrownBy(() -> orders.createOrder(shopper, request(null, product, product(5)), key))
                .isInstanceOf(IllegalStateException.class);

        String raced = UUID.randomUUID().toString();
        Outcome<OrderDto> outcome = race(i -> () -> orders.createOrder(shopper, request(null, product), raced));

        // Losers hit the unique index and roll back; the controller answers them with the winner's order.
        assertThat(outcome.successes()).extracting(OrderDto::getId)
                .containsOnly(outcome.successes().get(0).getId());
        assertThat(reload(product).getReservedQuantity()).isEqualTo(2);
    }

    @Test
    @DisplayName("An unpaid order past the payment window is cancelled and its stock released; others are not")
    void unpaidOrdersExpire() {
        Product product = product(10);
        User shopper = users(1).get(0);
        UUID stale = UUID.fromString(orders.createOrder(shopper, request(null, product)).getId());
        UUID fresh = UUID.fromString(orders.createOrder(shopper, request(null, product)).getId());
        UUID paid = UUID.fromString(orders.createOrder(shopper, request(null, product)).getId());
        payments.pay(paid, shopper, new PayOrderRequest(PaymentMethod.CREDIT_CARD, "tok_visa"));
        Timestamp anHourAgo = Timestamp.valueOf(LocalDateTime.now().minusHours(1));
        jdbc.update("UPDATE orders SET created_at = ? WHERE id IN (?, ?)", anHourAgo, stale, paid);

        expiry.expireUnpaidOrders();

        assertThat(status(stale)).isEqualTo(OrderStatus.CANCELLED);
        assertThat(status(fresh)).isEqualTo(OrderStatus.PENDING);
        assertThat(status(paid)).isEqualTo(OrderStatus.CONFIRMED);
        assertThat(reload(product).getReservedQuantity()).isEqualTo(1);
        assertThat(reload(product).getStockQuantity()).isEqualTo(9);
    }

    private record Outcome<T>(List<T> successes, List<Throwable> failures) {
    }

    /** Runs one task per thread, all released together. */
    private <T> Outcome<T> race(IntFunction<Callable<T>> task) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        CountDownLatch start = new CountDownLatch(1);
        try {
            List<Future<T>> futures = new ArrayList<>();
            for (int i = 0; i < THREADS; i++) {
                Callable<T> work = task.apply(i);
                futures.add(pool.submit(() -> {
                    start.await();
                    return work.call();
                }));
            }
            start.countDown();
            Outcome<T> outcome = new Outcome<>(new ArrayList<>(), new ArrayList<>());
            for (Future<T> future : futures) {
                try {
                    outcome.successes().add(future.get(30, TimeUnit.SECONDS));
                } catch (ExecutionException e) {
                    outcome.failures().add(e.getCause());
                }
            }
            return outcome;
        } finally {
            pool.shutdownNow();
        }
    }

    private static String shortId() {
        return UUID.randomUUID().toString().substring(0, 8);
    }

    private List<User> users(int count) {
        List<User> result = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            String name = "race-" + shortId();
            User user = new User();
            user.setUsername(name);
            user.setEmail(name + "@example.com");
            user.setPassword("not-used-by-these-tests");
            user.setRole(Role.CUSTOMER);
            result.add(userRepository.save(user));
        }
        return result;
    }

    private Product product(int stock) {
        String id = shortId();
        Product product = new Product();
        product.setName("Race " + id);
        product.setSlug("race-" + id);
        product.setSku("RACE-" + id);
        product.setPrice(new BigDecimal("50.00"));
        product.setStockQuantity(stock);
        product.setStatus(ProductStatus.ACTIVE);
        return productRepository.save(product);
    }

    private Product reload(Product product) {
        return productRepository.findById(product.getId()).orElseThrow();
    }

    private OrderStatus status(UUID orderId) {
        return orderRepository.findById(orderId).orElseThrow().getStatus();
    }

    private CreateOrderRequest request(String code, Product... products) {
        CreateOrderRequest request = new CreateOrderRequest();
        List<CreateOrderRequest.OrderItemRequest> items = new ArrayList<>();
        for (Product p : products) {
            CreateOrderRequest.OrderItemRequest item = new CreateOrderRequest.OrderItemRequest();
            item.setProductId(p.getId().toString());
            item.setQuantity(1);
            items.add(item);
        }
        request.setItems(items);
        request.setShippingAddress(new AddressDto("1 Main St", null, "Austin", "TX", "78701", "US", null));
        request.setDiscountCode(code);
        return request;
    }
}
