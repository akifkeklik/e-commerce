package com.ecommerce.api.v1;

import com.ecommerce.BaseIntegrationTest;
import com.ecommerce.domain.product.Category;
import com.ecommerce.domain.product.Product;
import com.ecommerce.domain.product.ProductStatus;
import com.ecommerce.infrastructure.repository.CategoryRepository;
import com.ecommerce.infrastructure.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The public catalogue endpoints the storefront reads: listings by category and search are
 * sortable, sorting is limited to known fields, and lazily loaded associations serialize.
 */
class ProductControllerIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private ProductRepository productRepository;

    private String run;
    private Category category;

    @BeforeEach
    void catalogue() {
        run = UUID.randomUUID().toString().substring(0, 8);
        category = new Category();
        category.setName("Lamps " + run);
        category.setSlug("lamps-" + run);
        category.setActive(true);
        category = categoryRepository.save(category);

        product("Cheap lamp", "19.00", ProductStatus.ACTIVE);
        product("Dear lamp", "190.00", ProductStatus.ACTIVE);
        product("Mid lamp", "79.00", ProductStatus.ACTIVE);
        product("Draft lamp", "5.00", ProductStatus.DRAFT);
    }

    private void product(String name, String price, ProductStatus productStatus) {
        Product p = new Product();
        p.setName(name + " " + run);
        p.setSlug(name.toLowerCase().replace(' ', '-') + "-" + run);
        p.setSku(name.substring(0, 3).toUpperCase() + "-" + UUID.randomUUID().toString().substring(0, 8));
        p.setPrice(new BigDecimal(price));
        p.setStockQuantity(5);
        p.setStatus(productStatus);
        p.setCategory(category);
        p.setTags(Set.of("lighting", "home"));
        productRepository.save(p);
    }

    @Test
    @DisplayName("A category listing is sorted on request and shows only published products")
    void categoryListingSorts() throws Exception {
        mockMvc.perform(get("/api/v1/products/category/" + category.getId())
                        .param("sortBy", "price").param("sortDir", "asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[*].price").value(contains(19.0, 79.0, 190.0)))
                // Tags are a lazy collection: it must be copied before the response is written.
                .andExpect(jsonPath("$.content[0].tags").value(contains("home", "lighting")));
    }

    @Test
    @DisplayName("Search is sortable too")
    void searchSorts() throws Exception {
        mockMvc.perform(get("/api/v1/products/search").param("q", run)
                        .param("sortBy", "price").param("sortDir", "desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].price").value(contains(190.0, 79.0, 19.0)));
    }

    @Test
    @DisplayName("Sorting by an unknown field is a 400, not a server error")
    void unknownSortFieldIsRejected() throws Exception {
        mockMvc.perform(get("/api/v1/products").param("sortBy", "costPrice"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Categories report how many published products they hold")
    void categoryCountsPublishedProducts() throws Exception {
        mockMvc.perform(get("/api/v1/categories/" + category.getSlug()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.productCount").value(3));
    }
}
