package com.ecommerce.application.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.Optional;
import com.ecommerce.application.dto.common.AddressDto;
import com.ecommerce.application.dto.common.PagedResponse;
import com.ecommerce.application.dto.order.CreateOrderRequest;
import com.ecommerce.application.dto.order.OrderDto;
import com.ecommerce.domain.exception.EntityNotFoundException;
import com.ecommerce.domain.exception.InsufficientStockException;
import com.ecommerce.domain.order.Order;
import com.ecommerce.domain.order.OrderItem;
import com.ecommerce.domain.order.OrderStatus;
import com.ecommerce.domain.product.Product;
import com.ecommerce.domain.user.Address;
import com.ecommerce.domain.user.User;
import com.ecommerce.infrastructure.repository.OrderRepository;
import com.ecommerce.infrastructure.repository.ProductRepository;
import com.ecommerce.application.service.DiscountService.AppliedDiscount;
import com.ecommerce.application.payment.PaymentGateway;
import com.ecommerce.domain.exception.PaymentException;
import com.ecommerce.domain.payment.Payment;
import com.ecommerce.infrastructure.repository.PaymentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service for order operations.
 */
@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final DiscountService discountService;
    private final PaymentRepository paymentRepository;
    private final PaymentGateway paymentGateway;

    public OrderService(OrderRepository orderRepository, ProductRepository productRepository,
            DiscountService discountService, PaymentRepository paymentRepository,
            PaymentGateway paymentGateway) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.discountService = discountService;
        this.paymentRepository = paymentRepository;
        this.paymentGateway = paymentGateway;
    }

    /**
     * Creates a new order.
     */
    @Transactional
    public OrderDto createOrder(User user, CreateOrderRequest request) {
        return createOrder(user, request, null);
    }

    /**
     * Creates an order once per Idempotency-Key: repeating the same request returns the first order,
     * reusing the key for a different request is refused.
     */
    @Transactional
    public OrderDto createOrder(User user, CreateOrderRequest request, String idempotencyKey) {
        String key = idempotencyKey == null || idempotencyKey.isBlank() ? null : idempotencyKey.trim();
        if (key != null && key.length() > 80) {
            throw new IllegalArgumentException("Idempotency-Key must be at most 80 characters");
        }
        if (key != null) {
            OrderDto existing = findByIdempotencyKey(user, request, key).orElse(null);
            if (existing != null) {
                return existing;
            }
        }
        // Build order
        Order order = new Order();
        order.setOrderNumber(Order.generateOrderNumber());
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        order.setShippingAddress(toAddress(request.getShippingAddress()));
        order.setBillingAddress(request.getBillingAddress() != null
                ? toAddress(request.getBillingAddress())
                : toAddress(request.getShippingAddress()));
        order.setNotes(request.getNotes());
        if (key != null) {
            order.setIdempotency(key, hash(request));
        }

        BigDecimal subtotal = BigDecimal.ZERO;

        // Process items. Product rows are always locked in id order, so two orders for the same
        // products listed in a different order cannot deadlock.
        List<CreateOrderRequest.OrderItemRequest> sorted = request.getItems().stream()
                .sorted(Comparator.comparing(CreateOrderRequest.OrderItemRequest::getProductId))
                .toList();
        for (CreateOrderRequest.OrderItemRequest itemRequest : sorted) {
            Product product = productRepository.findActiveByIdForUpdate(UUID.fromString(itemRequest.getProductId()))
                    .orElseThrow(() -> new EntityNotFoundException("Product", itemRequest.getProductId()));

            // Check and reserve stock
            if (product.getAvailableQuantity() < itemRequest.getQuantity()) {
                throw new InsufficientStockException(
                        product.getSku(),
                        itemRequest.getQuantity(),
                        product.getAvailableQuantity());
            }
            product.reserveStock(itemRequest.getQuantity());
            productRepository.save(product);

            // Create order item
            OrderItem orderItem = OrderItem.fromProduct(product, itemRequest.getQuantity());
            order.addItem(orderItem);
            subtotal = subtotal.add(orderItem.getTotal());
        }

        // A code is checked and its use recorded in this transaction: a rejected code fails the whole order.
        if (request.getDiscountCode() != null && !request.getDiscountCode().isBlank()) {
            AppliedDiscount applied = discountService.apply(request.getDiscountCode(), user, order.getItems());
            order.setDiscountCode(applied.code());
            order.setDiscountAmount(applied.amount());
        }

        // Set totals
        order.setSubtotal(subtotal);
        order.setTotal(
                subtotal.add(order.getShippingAmount()).add(order.getTaxAmount()).subtract(order.getDiscountAmount()));

        order = orderRepository.save(order);
        log.info("Order created: {} for user: {}", order.getOrderNumber(), user.getUsername());

        return toDto(order);
    }

    /**
     * Gets an order by ID.
     */
    @Transactional(readOnly = true)
    public OrderDto getOrder(UUID orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new EntityNotFoundException("Order", orderId));
        return toDto(order);
    }

    /** Returns an order only to its owner or an administrator. */
    @Transactional(readOnly = true)
    public OrderDto getOrder(UUID orderId, User currentUser) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new EntityNotFoundException("Order", orderId));
        assertCanAccessOrder(order, currentUser);
        return toDto(order);
    }

    /**
     * Gets an order by order number.
     */
    @Transactional(readOnly = true)
    public OrderDto getOrderByNumber(String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new EntityNotFoundException("Order", orderNumber));
        return toDto(order);
    }

    /** Returns an order by number only to its owner or an administrator. */
    @Transactional(readOnly = true)
    public OrderDto getOrderByNumber(String orderNumber, User currentUser) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new EntityNotFoundException("Order", orderNumber));
        assertCanAccessOrder(order, currentUser);
        return toDto(order);
    }

    /**
     * Gets orders for a user.
     */
    @Transactional(readOnly = true)
    public PagedResponse<OrderDto> getUserOrders(User user, Pageable pageable) {
        Page<Order> orders = orderRepository.findByUserId(user.getId(), pageable);
        return PagedResponse.of(orders.map(this::toDto));
    }

    /**
     * Confirms an order after payment.
     */
    @Transactional
    public OrderDto confirmOrder(UUID orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new EntityNotFoundException("Order", orderId));

        order.confirm();

        // Confirm stock reduction
        for (OrderItem item : order.getItems()) {
            Product product = item.getProduct();
            product.confirmSale(item.getQuantity());
            productRepository.save(product);
        }

        order = orderRepository.save(order);
        log.info("Order confirmed: {}", order.getOrderNumber());

        return toDto(order);
    }

    /**
     * Cancels an order.
     */
    @Transactional
    public OrderDto cancelOrder(UUID orderId, String reason) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new EntityNotFoundException("Order", orderId));
        return cancelOrderEntity(order, reason);
    }

    /** A customer may cancel only their own order; administrators may cancel any order. */
    @Transactional
    public OrderDto cancelOrder(UUID orderId, String reason, User currentUser) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new EntityNotFoundException("Order", orderId));
        assertCanAccessOrder(order, currentUser);
        return cancelOrderEntity(order, reason);
    }

    /**
     * Cancels one order that was never paid, releasing its stock and discount use. The row is locked
     * and rechecked, so an order being paid at the same moment is left alone.
     */
    @Transactional
    public boolean expireUnpaidOrder(UUID orderId, LocalDateTime createdBefore) {
        Order order = orderRepository.findByIdForUpdate(orderId).orElse(null);
        if (order == null || order.getStatus() != OrderStatus.PENDING || !order.getCreatedAt().isBefore(createdBefore)) {
            return false;
        }
        cancelOrderEntity(order, "Payment window expired");
        return true;
    }

    /** The order already created with this key, if any. */
    @Transactional(readOnly = true)
    public Optional<OrderDto> findByIdempotencyKey(User user, CreateOrderRequest request, String key) {
        return orderRepository.findByUserIdAndIdempotencyKey(user.getId(), key.trim()).map(order -> {
            if (!hash(request).equals(order.getRequestHash())) {
                throw new IllegalStateException("This Idempotency-Key was already used for a different order");
            }
            return toDto(order);
        });
    }

    private static String hash(CreateOrderRequest request) {
        StringBuilder text = new StringBuilder();
        request.getItems().stream()
                .sorted(Comparator.comparing(CreateOrderRequest.OrderItemRequest::getProductId))
                .forEach(i -> text.append(i.getProductId()).append('x').append(i.getQuantity()).append(';'));
        for (AddressDto a : new AddressDto[] { request.getShippingAddress(), request.getBillingAddress() }) {
            if (a != null) {
                text.append(String.join("|", String.valueOf(a.getStreetAddress()), String.valueOf(a.getAddressLine2()),
                        String.valueOf(a.getCity()), String.valueOf(a.getState()), String.valueOf(a.getPostalCode()),
                        String.valueOf(a.getCountry()), String.valueOf(a.getPhoneNumber())));
            }
            text.append(';');
        }
        text.append(request.getDiscountCode()).append(';').append(request.getNotes());
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(text.toString().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }

    private OrderDto cancelOrderEntity(Order order, String reason) {
        if (!order.isCancellable()) {
            throw new IllegalStateException("Order cannot be cancelled in current state");
        }

        OrderStatus previousStatus = order.getStatus();
        order.cancel(reason);
        if (order.getDiscountCode() != null) {
            discountService.release(order.getDiscountCode());
        }
        refundIfPaid(order, reason);

        // Pending orders only hold a reservation. Confirmed orders have already
        // reduced on-hand stock, so cancellation must put those units back.
        for (OrderItem item : order.getItems().stream()
                .sorted(Comparator.comparing(i -> i.getProduct().getId().toString()))
                .toList()) {
            Product product = productRepository.findByIdForUpdate(item.getProduct().getId())
                    .orElseThrow(() -> new EntityNotFoundException("Product", item.getProduct().getId()));
            if (previousStatus == OrderStatus.PENDING) {
                product.releaseStock(item.getQuantity());
            } else {
                product.reverseSale(item.getQuantity());
            }
            productRepository.save(product);
        }

        order = orderRepository.save(order);
        log.info("Order cancelled: {} - Reason: {}", order.getOrderNumber(), reason);
        return toDto(order);
    }

    /**
     * A paid order is refunded in full when it is cancelled. If the provider refuses the refund,
     * the exception rolls the cancellation back so stock, order and money stay consistent.
     */
    private void refundIfPaid(Order order, String reason) {
        paymentRepository.findByOrderId(order.getId())
                .filter(Payment::isRefundable)
                .ifPresent(payment -> {
                    var result = paymentGateway.refund(payment.getProviderTransactionId(),
                            payment.getRefundableAmount(), payment.getCurrency());
                    if (!result.succeeded()) {
                        throw new PaymentException("Refund failed, order not cancelled: " + result.failureReason());
                    }
                    payment.refund(payment.getRefundableAmount(), reason);
                    paymentRepository.save(payment);
                    log.info("Refunded order {}", order.getOrderNumber());
                });
    }

    private void assertCanAccessOrder(Order order, User currentUser) {
        if (currentUser == null) {
            throw new org.springframework.security.access.AccessDeniedException("Authentication required");
        }

        boolean isAdmin = currentUser.getRole() == com.ecommerce.domain.user.Role.ADMIN;
        boolean isOwner = order.getUser() != null
                && order.getUser().getId().equals(currentUser.getId());

        if (!isAdmin && !isOwner) {
            throw new org.springframework.security.access.AccessDeniedException("You cannot access this order");
        }
    }

    /**
     * Updates order status.
     */
    @Transactional
    public OrderDto updateOrderStatus(UUID orderId, OrderStatus status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new EntityNotFoundException("Order", orderId));

        switch (status) {
            case PROCESSING -> order.startProcessing();
            case SHIPPED -> order.ship(null);
            case OUT_FOR_DELIVERY -> order.markOutForDelivery();
            case DELIVERED -> order.deliver();
            default -> throw new IllegalArgumentException(
                    "Use the dedicated order action for status: " + status);
        }
        order = orderRepository.save(order);

        return toDto(order);
    }

    private Address toAddress(AddressDto dto) {
        return new Address(
                dto.getStreetAddress(),
                dto.getAddressLine2(),
                dto.getCity(),
                dto.getState(),
                dto.getPostalCode(),
                dto.getCountry(),
                dto.getPhoneNumber());
    }

    private AddressDto toAddressDto(Address address) {
        if (address == null)
            return null;
        return new AddressDto(
                address.getStreetAddress(),
                address.getAddressLine2(),
                address.getCity(),
                address.getState(),
                address.getPostalCode(),
                address.getCountry(),
                address.getPhoneNumber());
    }

    private OrderDto toDto(Order order) {
        OrderDto dto = new OrderDto();
        dto.setId(order.getId().toString());
        dto.setOrderNumber(order.getOrderNumber());
        dto.setStatus(order.getStatus().name());
        dto.setItems(order.getItems().stream()
                .map(item -> {
                    OrderDto.OrderItemDto itemDto = new OrderDto.OrderItemDto();
                    itemDto.setId(item.getId().toString());
                    itemDto.setProductId(item.getProduct() != null ? item.getProduct().getId().toString() : null);
                    itemDto.setProductName(item.getProductName());
                    itemDto.setProductSku(item.getProductSku());
                    itemDto.setProductImage(item.getProductImage());
                    itemDto.setQuantity(item.getQuantity());
                    itemDto.setUnitPrice(item.getUnitPrice());
                    itemDto.setDiscountAmount(item.getDiscountAmount());
                    itemDto.setTotal(item.getTotal());
                    return itemDto;
                })
                .collect(Collectors.toList()));
        dto.setShippingAddress(toAddressDto(order.getShippingAddress()));
        dto.setBillingAddress(toAddressDto(order.getBillingAddress()));
        dto.setSubtotal(order.getSubtotal());
        dto.setDiscountAmount(order.getDiscountAmount());
        dto.setDiscountCode(order.getDiscountCode());
        dto.setTaxAmount(order.getTaxAmount());
        dto.setShippingAmount(order.getShippingAmount());
        dto.setTotal(order.getTotal());
        dto.setCurrency(order.getCurrency());
        dto.setNotes(order.getNotes());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setCompletedAt(order.getCompletedAt());
        dto.setItemCount(order.getItemCount());
        // The payment lives in its own table; without it clients cannot show whether an order is paid.
        paymentRepository.findByOrderId(order.getId()).ifPresent(payment -> dto.setPayment(new OrderDto.PaymentDto(
                payment.getId() != null ? payment.getId().toString() : null,
                payment.getStatus().name(),
                payment.getMethod() != null ? payment.getMethod().name() : null,
                payment.getAmount(),
                payment.getProviderTransactionId(),
                payment.getCardLastFour(),
                payment.getCardBrand(),
                payment.getProcessedAt())));
        return dto;
    }
}
