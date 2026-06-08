package com.didshub.app.data.api

import com.didshub.app.data.model.*
import retrofit2.Response
import retrofit2.http.*

interface ApiService {

    // ===== AUTH =====
    @POST("auth/login")
    suspend fun login(@Body request: LoginRequest): Response<AuthResponse>

    @POST("auth/register")
    suspend fun register(@Body request: RegisterRequest): Response<AuthResponse>

    @GET("auth/profile")
    suspend fun getProfile(): Response<ProfileResponse>

    @PUT("auth/profile")
    suspend fun updateProfile(@Body request: UpdateProfileRequest): Response<ApiResponse>

    @GET("auth/addresses")
    suspend fun getAddresses(): Response<AddressListResponse>

    @POST("auth/addresses")
    suspend fun addAddress(@Body request: AddressRequest): Response<ApiResponse>

    // ===== PRODUCTS =====
    @GET("products")
    suspend fun getProducts(
        @Query("brand") brand: String? = null,
        @Query("category") category: String? = null,
        @Query("min_price") minPrice: Double? = null,
        @Query("max_price") maxPrice: Double? = null,
        @Query("sort") sort: String? = null,
        @Query("order") order: String? = null,
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 20,
        @Query("search") search: String? = null
    ): Response<ProductListResponse>

    @GET("products/{id}")
    suspend fun getProductById(@Path("id") id: Int): Response<ProductDetailResponse>

    @GET("products/categories")
    suspend fun getCategories(): Response<CategoryListResponse>

    @GET("products/brands")
    suspend fun getBrands(): Response<BrandListResponse>

    // ===== CART =====
    @GET("shop/cart")
    suspend fun getCart(): Response<CartResponse>

    @POST("shop/cart")
    suspend fun addToCart(@Body request: CartRequest): Response<ApiResponse>

    @PUT("shop/cart/{itemId}")
    suspend fun updateCartItem(@Path("itemId") itemId: Int, @Body request: UpdateCartRequest): Response<ApiResponse>

    @DELETE("shop/cart/{itemId}")
    suspend fun removeFromCart(@Path("itemId") itemId: Int): Response<ApiResponse>

    @DELETE("shop/cart")
    suspend fun clearCart(): Response<ApiResponse>

    // ===== WISHLIST =====
    @GET("shop/wishlist")
    suspend fun getWishlist(): Response<WishlistResponse>

    @POST("shop/wishlist")
    suspend fun addToWishlist(@Body request: WishlistRequest): Response<ApiResponse>

    @DELETE("shop/wishlist/{itemId}")
    suspend fun removeFromWishlist(@Path("itemId") itemId: Int): Response<ApiResponse>

    // ===== ORDERS =====
    @POST("orders")
    suspend fun placeOrder(@Body request: OrderRequest): Response<OrderPlaceResponse>

    @GET("orders")
    suspend fun getOrders(): Response<OrderListResponse>

    @GET("orders/{id}")
    suspend fun getOrderById(@Path("id") id: Int): Response<OrderDetailResponse>

    // ===== REVIEWS =====
    @POST("reviews")
    suspend fun addReview(@Body request: ReviewRequest): Response<ApiResponse>

    @GET("reviews/product/{productId}")
    suspend fun getProductReviews(@Path("productId") productId: Int): Response<ReviewListResponse>

    @GET("reviews/notifications")
    suspend fun getNotifications(): Response<NotificationListResponse>

    // ===== AI ASSISTANT =====
    @POST("ai/ask")
    suspend fun askAI(@Body request: AIRequest): Response<AIResponse>
}
