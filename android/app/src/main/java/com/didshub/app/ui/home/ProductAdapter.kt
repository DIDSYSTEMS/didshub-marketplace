package com.didshub.app.ui.home

import android.graphics.Paint
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import coil.load
import com.didshub.app.R
import com.didshub.app.data.model.Product
import com.didshub.app.databinding.ItemProductBinding
import java.text.NumberFormat
import java.util.Locale

class ProductAdapter(
    private var products: List<Product> = emptyList(),
    private val onProductClick: (Product) -> Unit,
    private val onWishlistClick: (Product, isFav: Boolean) -> Unit,
    private var wishlistIds: Set<Int> = emptySet()
) : RecyclerView.Adapter<ProductAdapter.ProductViewHolder>() {

    fun updateProducts(newProducts: List<Product>) {
        products = newProducts
        notifyDataSetChanged()
    }

    fun updateWishlist(newWishlistIds: Set<Int>) {
        wishlistIds = newWishlistIds
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ProductViewHolder {
        val binding = ItemProductBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ProductViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ProductViewHolder, position: Int) {
        holder.bind(products[position])
    }

    override fun getItemCount(): Int = products.size

    inner class ProductViewHolder(private val binding: ItemProductBinding) : RecyclerView.ViewHolder(binding.root) {
        fun bind(product: Product) {
            val currencySymbol = "₦"

            binding.tvProductBrand.text = product.brandName?.uppercase(Locale.ROOT) ?: ""
            binding.tvProductName.text = product.name
            binding.tvRating.text = String.format(Locale.getDefault(), "%.1f", product.rating)

            if (product.hasDiscount) {
                binding.tvProductPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", product.discountPrice)}"
                binding.tvProductDiscountPrice.visibility = View.VISIBLE
                binding.tvProductDiscountPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", product.price)}"
                binding.tvProductDiscountPrice.paintFlags = binding.tvProductDiscountPrice.paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
            } else {
                binding.tvProductPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", product.price)}"
                binding.tvProductDiscountPrice.visibility = View.GONE
            }

            // Load product primary image
            binding.ivProductImage.load(product.primaryImage) {
                crossfade(true)
                placeholder(R.drawable.ic_home)
                error(R.drawable.ic_home)
            }

            // Wishlist heart
            val isWishlisted = wishlistIds.contains(product.id)
            if (isWishlisted) {
                binding.btnWishlist.setImageResource(R.drawable.ic_wishlist)
                binding.btnWishlist.setColorFilter(ContextCompat.getColor(binding.root.context, R.color.colorSecondary))
            } else {
                binding.btnWishlist.setImageResource(R.drawable.ic_wishlist)
                binding.btnWishlist.setColorFilter(ContextCompat.getColor(binding.root.context, R.color.textSecondary))
            }

            binding.btnWishlist.setOnClickListener {
                onWishlistClick(product, !isWishlisted)
            }

            binding.root.setOnClickListener {
                onProductClick(product)
            }
        }
    }
}
