package com.didshub.app.data.repository

import com.didshub.app.data.api.ApiService
import com.didshub.app.data.model.*
import retrofit2.Response

class CartRepository(private val apiService: ApiService) {

    suspend fun getCart(): Response<CartResponse> {
        return apiService.getCart()
    }

    suspend fun addToCart(productId: Int, quantity: Int, size: String, color: String): Response<ApiResponse> {
        return apiService.addToCart(CartRequest(productId, quantity, size, color))
    }

    suspend fun updateCartItem(itemId: Int, quantity: Int): Response<ApiResponse> {
        return apiService.updateCartItem(itemId, UpdateCartRequest(quantity))
    }

    suspend fun removeFromCart(itemId: Int): Response<ApiResponse> {
        return apiService.removeFromCart(itemId)
    }

    suspend fun clearCart(): Response<ApiResponse> {
        return apiService.clearCart()
    }

    suspend fun getWishlist(): Response<WishlistResponse> {
        return apiService.getWishlist()
    }

    suspend fun addToWishlist(productId: Int): Response<ApiResponse> {
        return apiService.addToWishlist(WishlistRequest(productId))
    }

    suspend fun removeFromWishlist(itemId: Int): Response<ApiResponse> {
        return apiService.removeFromWishlist(itemId)
    }

    suspend fun placeOrder(addressId: Int, couponCode: String?, paymentMethod: String): Response<OrderPlaceResponse> {
        return apiService.placeOrder(OrderRequest(addressId, couponCode, paymentMethod))
    }

    suspend fun getOrders(): Response<OrderListResponse> {
        return apiService.getOrders()
    }

    suspend fun getOrderById(id: Int): Response<OrderDetailResponse> {
        return apiService.getOrderById(id)
    }

    suspend fun addReview(productId: Int, rating: Int, comment: String?): Response<ApiResponse> {
        return apiService.addReview(ReviewRequest(productId, rating, comment))
    }

    suspend fun getProductReviews(productId: Int): Response<ReviewListResponse> {
        return apiService.getProductReviews(productId)
    }
}
