package com.didshub.app.data.repository

import com.didshub.app.data.api.ApiService
import com.didshub.app.data.model.*
import retrofit2.Response

class ProductRepository(private val apiService: ApiService) {

    suspend fun getProducts(
        brand: String? = null,
        category: String? = null,
        minPrice: Double? = null,
        maxPrice: Double? = null,
        sort: String? = null,
        order: String? = null,
        page: Int = 1,
        limit: Int = 20,
        search: String? = null
    ): Response<ProductListResponse> {
        return apiService.getProducts(brand, category, minPrice, maxPrice, sort, order, page, limit, search)
    }

    suspend fun getProductById(id: Int): Response<ProductDetailResponse> {
        return apiService.getProductById(id)
    }

    suspend fun getCategories(): Response<CategoryListResponse> {
        return apiService.getCategories()
    }

    suspend fun getBrands(): Response<BrandListResponse> {
        return apiService.getBrands()
    }

    suspend fun askAI(prompt: String): Response<AIResponse> {
        return apiService.askAI(AIRequest(prompt))
    }
}
