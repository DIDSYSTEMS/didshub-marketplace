package com.didshub.app.data.model

import com.google.gson.annotations.SerializedName

// ===== AUTH =====
data class LoginRequest(val email: String, val password: String)
data class RegisterRequest(@SerializedName("full_name") val fullName: String, val email: String, val password: String, val phone: String?)
data class UpdateProfileRequest(@SerializedName("full_name") val fullName: String, val phone: String?)
data class AddressRequest(val title: String, val street: String, val city: String, val state: String, @SerializedName("zip_code") val zipCode: String, val country: String, val phone: String, @SerializedName("is_default") val isDefault: Boolean)

data class AuthResponse(val success: Boolean, val message: String?, val token: String?, val user: User?)
data class ProfileResponse(val success: Boolean, val data: User?)
data class AddressListResponse(val success: Boolean, val data: List<Address>?)

data class User(
    val id: Int,
    @SerializedName("full_name") val fullName: String,
    val email: String,
    val role: String,
    val phone: String?,
    @SerializedName("created_at") val createdAt: String?
)

data class Address(
    val id: Int,
    @SerializedName("user_id") val userId: Int,
    val title: String,
    val street: String,
    val city: String,
    val state: String,
    @SerializedName("zip_code") val zipCode: String,
    val country: String,
    val phone: String,
    @SerializedName("is_default") val isDefault: Boolean
)

// ===== PRODUCTS =====
data class Product(
    val id: Int,
    val name: String,
    val description: String?,
    val price: Double,
    @SerializedName("discount_price") val discountPrice: Double?,
    @SerializedName("stock_quantity") val stockQuantity: Int,
    @SerializedName("available_sizes") val availableSizes: String,
    @SerializedName("available_colors") val availableColors: String,
    val rating: Double,
    val status: String,
    @SerializedName("brand_name") val brandName: String?,
    @SerializedName("brand_slug") val brandSlug: String?,
    @SerializedName("category_name") val categoryName: String?,
    @SerializedName("primary_image") val primaryImage: String?,
    val images: List<ProductImage>?,
    val reviews: List<Review>?
) {
    val effectivePrice: Double get() = discountPrice ?: price
    val hasDiscount: Boolean get() = discountPrice != null && discountPrice < price
    val sizeList: List<String> get() = availableSizes.split(",").map { it.trim() }
    val colorList: List<String> get() = availableColors.split(",").map { it.trim() }
}

data class ProductImage(val id: Int, @SerializedName("image_url") val imageUrl: String, @SerializedName("is_primary") val isPrimary: Boolean)

data class Category(val id: Int, val name: String, val slug: String)
data class Brand(val id: Int, val name: String, val slug: String, @SerializedName("logo_url") val logoUrl: String?)

data class ProductListResponse(val success: Boolean, val data: List<Product>?, val total: Int?, val page: Int?, val limit: Int?)
data class ProductDetailResponse(val success: Boolean, val data: Product?)
data class CategoryListResponse(val success: Boolean, val data: List<Category>?)
data class BrandListResponse(val success: Boolean, val data: List<Brand>?)

// ===== CART =====
data class CartItem(
    val id: Int,
    @SerializedName("product_id") val productId: Int,
    val name: String,
    val price: Double,
    @SerializedName("discount_price") val discountPrice: Double?,
    val quantity: Int,
    val size: String,
    val color: String,
    val image: String?
) {
    val effectivePrice: Double get() = discountPrice ?: price
    val lineTotal: Double get() = effectivePrice * quantity
}

data class CartRequest(@SerializedName("product_id") val productId: Int, val quantity: Int, val size: String, val color: String)
data class UpdateCartRequest(val quantity: Int)
data class CartResponse(val success: Boolean, val data: List<CartItem>?)

// ===== WISHLIST =====
data class WishlistItem(val id: Int, @SerializedName("product_id") val productId: Int, val name: String, val price: Double, @SerializedName("discount_price") val discountPrice: Double?, val rating: Double, val image: String?)
data class WishlistRequest(@SerializedName("product_id") val productId: Int)
data class WishlistResponse(val success: Boolean, val data: List<WishlistItem>?)

// ===== ORDERS =====
data class Order(
    val id: Int,
    val subtotal: Double,
    val discount: Double,
    @SerializedName("delivery_fee") val deliveryFee: Double,
    @SerializedName("total_price") val totalPrice: Double,
    val status: String,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("coupon_code") val couponCode: String?,
    val city: String?,
    val state: String?,
    val items: List<OrderItem>?,
    // Detail fields
    val street: String?,
    val country: String?,
    @SerializedName("courier_name") val courierName: String?,
    @SerializedName("tracking_number") val trackingNumber: String?,
    @SerializedName("shipment_status") val shipmentStatus: String?,
    @SerializedName("payment_status") val paymentStatus: String?,
    @SerializedName("payment_method") val paymentMethod: String?
)

data class OrderItem(val id: Int, @SerializedName("product_id") val productId: Int, val name: String, val quantity: Int, val price: Double, val size: String, val color: String, val image: String?)

data class OrderRequest(@SerializedName("address_id") val addressId: Int, @SerializedName("coupon_code") val couponCode: String?, @SerializedName("payment_method") val paymentMethod: String)
data class OrderPlaceResponse(val success: Boolean, val message: String?, val data: OrderPlaceData?)
data class OrderPlaceData(@SerializedName("order_id") val orderId: Int, @SerializedName("total_price") val totalPrice: Double)
data class OrderListResponse(val success: Boolean, val data: List<Order>?)
data class OrderDetailResponse(val success: Boolean, val data: Order?)

// ===== REVIEWS =====
data class Review(val id: Int, @SerializedName("product_id") val productId: Int, @SerializedName("user_id") val userId: Int, val rating: Int, val comment: String?, @SerializedName("created_at") val createdAt: String?, @SerializedName("reviewer_name") val reviewerName: String?)
data class ReviewRequest(@SerializedName("product_id") val productId: Int, val rating: Int, val comment: String?)
data class ReviewListResponse(val success: Boolean, val data: List<Review>?)

// ===== NOTIFICATIONS =====
data class Notification(val id: Int, val title: String, val message: String, val type: String, @SerializedName("is_read") val isRead: Boolean, @SerializedName("created_at") val createdAt: String)
data class NotificationListResponse(val success: Boolean, val data: List<Notification>?)

// ===== AI =====
data class AIRequest(val prompt: String)
data class AIResponseData(val response: String)
data class AIResponse(val success: Boolean, val data: AIResponseData?)

// ===== CHAT =====
data class ChatMessage(val text: String, val isUser: Boolean, val timestamp: Long = System.currentTimeMillis())

// ===== GENERIC =====
data class ApiResponse(val success: Boolean, val message: String?)
