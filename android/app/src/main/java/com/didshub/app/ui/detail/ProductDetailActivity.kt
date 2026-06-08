package com.didshub.app.ui.detail

import android.os.Bundle
import android.view.View
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import coil.load
import com.didshub.app.R
import com.didshub.app.data.api.RetrofitClient
import com.didshub.app.data.model.CartRequest
import com.didshub.app.data.model.Product
import com.didshub.app.data.model.WishlistRequest
import com.didshub.app.databinding.ActivityProductDetailBinding
import com.google.android.material.chip.Chip
import kotlinx.coroutines.launch
import java.util.Locale

class ProductDetailActivity : AppCompatActivity() {

    private lateinit var binding: ActivityProductDetailBinding
    private lateinit var reviewAdapter: ReviewAdapter

    private var productId: Int = -1
    private var product: Product? = null

    private var selectedSize: String? = null
    private var selectedColor: String? = null

    private var isWishlisted = false
    private var wishlistId: Int? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityProductDetailBinding.inflate(layoutInflater)
        setContentView(binding.root)

        productId = intent.getIntExtra("PRODUCT_ID", -1)
        if (productId == -1) {
            Toast.makeText(this, "Product not found", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        setupViews()
        loadProductDetails()
        loadWishlistStatus()
    }

    private fun setupViews() {
        binding.btnBack.setOnClickListener { finish() }

        reviewAdapter = ReviewAdapter()
        binding.rvReviews.layoutManager = LinearLayoutManager(this)
        binding.rvReviews.adapter = reviewAdapter

        binding.btnWishlistDetail.setOnClickListener {
            toggleWishlist()
        }

        binding.btnAddToCart.setOnClickListener {
            performAddToCart()
        }
    }

    private fun loadProductDetails() {
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.getProductById(productId)
                if (response.isSuccessful && response.body() != null && response.body()!!.data != null) {
                    product = response.body()!!.data
                    bindProduct(product!!)
                } else {
                    Toast.makeText(this@ProductDetailActivity, "Failed to load product details", Toast.LENGTH_SHORT).show()
                }

                val reviewsResponse = RetrofitClient.instance.getProductReviews(productId)
                if (reviewsResponse.isSuccessful && reviewsResponse.body() != null) {
                    val reviewsList = reviewsResponse.body()!!.data ?: emptyList()
                    reviewAdapter.updateReviews(reviewsList)
                    binding.tvDetailRating.text = "${product?.rating} (${reviewsList.size} reviews)"
                }
            } catch (e: Exception) {
                Toast.makeText(this@ProductDetailActivity, "Error: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun loadWishlistStatus() {
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.getWishlist()
                if (response.isSuccessful && response.body() != null) {
                    val wishlistList = response.body()!!.data ?: emptyList()
                    val item = wishlistList.find { it.productId == productId }
                    isWishlisted = item != null
                    wishlistId = item?.id
                    updateWishlistIcon()
                }
            } catch (e: Exception) {
                // Ignore wishlist check error
            }
        }
    }

    private fun toggleWishlist() {
        lifecycleScope.launch {
            try {
                if (isWishlisted) {
                    val id = wishlistId
                    if (id != null) {
                        val response = RetrofitClient.instance.removeFromWishlist(id)
                        if (response.isSuccessful) {
                            isWishlisted = false
                            wishlistId = null
                            updateWishlistIcon()
                            Toast.makeText(this@ProductDetailActivity, "Removed from Wishlist", Toast.LENGTH_SHORT).show()
                        }
                    }
                } else {
                    val response = RetrofitClient.instance.addToWishlist(WishlistRequest(productId))
                    if (response.isSuccessful) {
                        isWishlisted = true
                        loadWishlistStatus()
                        Toast.makeText(this@ProductDetailActivity, "Added to Wishlist", Toast.LENGTH_SHORT).show()
                    }
                }
            } catch (e: Exception) {
                Toast.makeText(this@ProductDetailActivity, "Wishlist operation failed", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun updateWishlistIcon() {
        if (isWishlisted) {
            binding.btnWishlistDetail.setImageResource(R.drawable.ic_wishlist)
            binding.btnWishlistDetail.setColorFilter(ContextCompat.getColor(this, R.color.colorSecondary))
        } else {
            binding.btnWishlistDetail.setImageResource(R.drawable.ic_wishlist)
            binding.btnWishlistDetail.setColorFilter(ContextCompat.getColor(this, R.color.textSecondary))
        }
    }

    private fun bindProduct(product: Product) {
        binding.tvDetailBrand.text = product.brandName?.uppercase(Locale.ROOT) ?: ""
        binding.tvDetailName.text = product.name
        binding.tvDetailDescription.text = product.description ?: "No description available."
        binding.tvDetailRating.text = "${product.rating} (0 reviews)"

        val currencySymbol = "₦"
        if (product.hasDiscount) {
            binding.tvDetailPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", product.discountPrice)}"
            binding.tvDetailDiscountPrice.visibility = View.VISIBLE
            binding.tvDetailDiscountPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", product.price)}"
            binding.tvDetailDiscountPrice.paintFlags = binding.tvDetailDiscountPrice.paintFlags or android.graphics.Paint.STRIKE_THRU_TEXT_FLAG
        } else {
            binding.tvDetailPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", product.price)}"
            binding.tvDetailDiscountPrice.visibility = View.GONE
        }

        binding.ivProductDetailImage.load(product.primaryImage) {
            crossfade(true)
            placeholder(R.drawable.ic_home)
            error(R.drawable.ic_home)
        }

        binding.cgSizes.removeAllViews()
        for (size in product.sizeList) {
            val chip = Chip(this).apply {
                text = size
                isCheckable = true
                isClickable = true
                setOnCheckedChangeListener { _, isChecked ->
                    if (isChecked) {
                        selectedSize = size
                    } else if (selectedSize == size) {
                        selectedSize = null
                    }
                }
            }
            binding.cgSizes.addView(chip)
        }

        binding.cgColors.removeAllViews()
        for (color in product.colorList) {
            val chip = Chip(this).apply {
                text = color
                isCheckable = true
                isClickable = true
                setOnCheckedChangeListener { _, isChecked ->
                    if (isChecked) {
                        selectedColor = color
                    } else if (selectedColor == color) {
                        selectedColor = null
                    }
                }
            }
            binding.cgColors.addView(chip)
        }
    }

    private fun performAddToCart() {
        if (selectedSize == null) {
            Toast.makeText(this, "Please select a size", Toast.LENGTH_SHORT).show()
            return
        }
        if (selectedColor == null) {
            Toast.makeText(this, "Please select a color", Toast.LENGTH_SHORT).show()
            return
        }

        lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.addToCart(
                    CartRequest(productId, 1, selectedSize!!, selectedColor!!)
                )
                if (response.isSuccessful && response.body()?.success == true) {
                    Toast.makeText(this@ProductDetailActivity, "Added to Cart!", Toast.LENGTH_SHORT).show()
                    finish()
                } else {
                    Toast.makeText(this@ProductDetailActivity, response.body()?.message ?: "Failed to add to cart", Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(this@ProductDetailActivity, "Network error: ${e.localizedMessage}", Toast.LENGTH_SHORT).show()
            }
        }
    }
}
