package com.didshub.app.ui.cart

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import coil.load
import com.didshub.app.R
import com.didshub.app.data.model.CartItem
import com.didshub.app.databinding.ItemCartBinding
import java.util.Locale

class CartAdapter(
    private var items: List<CartItem> = emptyList(),
    private val onQuantityChanged: (CartItem, Int) -> Unit,
    private val onRemoveItem: (CartItem) -> Unit
) : RecyclerView.Adapter<CartAdapter.CartViewHolder>() {

    fun updateItems(newItems: List<CartItem>) {
        items = newItems
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): CartViewHolder {
        val binding = ItemCartBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return CartViewHolder(binding)
    }

    override fun onBindViewHolder(holder: CartViewHolder, position: Int) {
        holder.bind(items[position])
    }

    override fun getItemCount(): Int = items.size

    inner class CartViewHolder(private val binding: ItemCartBinding) : RecyclerView.ViewHolder(binding.root) {
        fun bind(item: CartItem) {
            val currencySymbol = "₦"

            binding.tvCartName.text = item.name
            binding.tvCartDetails.text = "Size: ${item.size} | Color: ${item.color}"
            binding.tvCartPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", item.lineTotal)}"
            binding.tvQuantity.text = item.quantity.toString()

            binding.ivCartImage.load(item.image) {
                crossfade(true)
                placeholder(R.drawable.ic_home)
                error(R.drawable.ic_home)
            }

            binding.btnPlus.setOnClickListener {
                onQuantityChanged(item, item.quantity + 1)
            }

            binding.btnMinus.setOnClickListener {
                if (item.quantity > 1) {
                    onQuantityChanged(item, item.quantity - 1)
                } else {
                    onRemoveItem(item)
                }
            }

            binding.btnRemove.setOnClickListener {
                onRemoveItem(item)
            }
        }
    }
}
