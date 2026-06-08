package com.didshub.app.ui.wishlist

import android.graphics.Paint
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import coil.load
import com.didshub.app.R
import com.didshub.app.data.model.WishlistItem
import com.didshub.app.databinding.ItemProductBinding
import java.util.Locale

class WishlistAdapter(
    private var items: List<WishlistItem> = emptyList(),
    private val onItemClick: (WishlistItem) -> Unit,
    private val onRemoveClick: (WishlistItem) -> Unit
) : RecyclerView.Adapter<WishlistAdapter.WishlistViewHolder>() {

    fun updateItems(newItems: List<WishlistItem>) {
        items = newItems
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): WishlistViewHolder {
        val binding = ItemProductBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return WishlistViewHolder(binding)
    }

    override fun onBindViewHolder(holder: WishlistViewHolder, position: Int) {
        holder.bind(items[position])
    }

    override fun getItemCount(): Int = items.size

    inner class WishlistViewHolder(private val binding: ItemProductBinding) : RecyclerView.ViewHolder(binding.root) {
        fun bind(item: WishlistItem) {
            val currencySymbol = "₦"

            binding.tvProductBrand.text = "SNEAKER"
            binding.tvProductName.text = item.name
            binding.tvRating.text = String.format(Locale.getDefault(), "%.1f", item.rating)

            val hasDiscount = item.discountPrice != null && item.discountPrice < item.price
            if (hasDiscount) {
                binding.tvProductPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", item.discountPrice)}"
                binding.tvProductDiscountPrice.visibility = View.VISIBLE
                binding.tvProductDiscountPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", item.price)}"
                binding.tvProductDiscountPrice.paintFlags = binding.tvProductDiscountPrice.paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
            } else {
                binding.tvProductPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", item.price)}"
                binding.tvProductDiscountPrice.visibility = View.GONE
            }

            binding.ivProductImage.load(item.image) {
                crossfade(true)
                placeholder(R.drawable.ic_home)
                error(R.drawable.ic_home)
            }

            binding.btnWishlist.setImageResource(R.drawable.ic_wishlist)
            binding.btnWishlist.setColorFilter(ContextCompat.getColor(binding.root.context, R.color.colorSecondary))

            binding.btnWishlist.setOnClickListener {
                onRemoveClick(item)
            }

            binding.root.setOnClickListener {
                onItemClick(item)
            }
        }
    }
}
