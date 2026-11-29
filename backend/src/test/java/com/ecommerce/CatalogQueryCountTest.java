package com.ecommerce;

import com.ecommerce.application.service.ProductService;
import com.ecommerce.domain.product.Category;
import com.ecommerce.domain.product.Product;
import com.ecommerce.domain.product.ProductImage;
import com.ecommerce.domain.product.ProductStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Listing a page of products must not cost extra queries per product (N+1). */
class CatalogQueryCountTest extends BaseIntegrationTest {

    @Autowired
    private ProductService productService;
    @Autowired
    private EntityManagerFactory entityManagerFactory;
    @Autowired
    private EntityManager entityManager;
    @Autowired
    private TransactionTemplate transaction;

    @Test
    void listingAPageUsesAConstantNumberOfQueries() {
        transaction.executeWithoutResult(status -> {
            Category category = new Category();
            category.setName("Query count");
            category.setSlug("query-count");
            entityManager.persist(category);
            for (int i = 0; i < 12; i++) {
                Product product = new Product();
                product.setName("Counted " + i);
                product.setSlug("counted-" + i);
                product.setSku("COUNTED-" + i);
                product.setPrice(BigDecimal.TEN);
                product.setStockQuantity(1);
                product.setStatus(ProductStatus.ACTIVE);
                product.setCategory(category);
                product.setTags(Set.of("tag" + i));
                entityManager.persist(product);
                ProductImage image = new ProductImage();
                image.setProduct(product);
                image.setUrl("https://example.com/" + i + ".jpg");
                entityManager.persist(image);
            }
        });

        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.setStatisticsEnabled(true);
        statistics.clear();

        var page = productService.getAllProducts(PageRequest.of(0, 12));

        assertEquals(12, page.getContent().size());
        long queries = statistics.getPrepareStatementCount();
        statistics.setStatisticsEnabled(false);
        // page + count + one batch each for category, images and tags (+ seller when set)
        assertTrue(queries <= 7, "expected a constant number of queries, got " + queries);
    }
}
