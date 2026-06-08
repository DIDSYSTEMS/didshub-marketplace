package com.didshub.app.ui.orders

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.didshub.app.data.model.Order
import com.didshub.app.databinding.ItemOrderBinding
import java.util.Locale

class OrderAdapter(
    private var orders: List<Order> = emptyList(),
    private val onTrackClick: (Order) -> Unit
) : RecyclerView.Adapter<OrderAdapter.OrderViewHolder>() {

    fun updateOrders(newOrders: List<Order>) {
        orders = newOrders
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): OrderViewHolder {
        val binding = ItemOrderBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return OrderViewHolder(binding)
    }

    override fun onBindViewHolder(holder: OrderViewHolder, position: Int) {
        holder.bind(orders[position])
    }

    override fun getItemCount(): Int = orders.size

    inner class OrderViewHolder(private val binding: ItemOrderBinding) : RecyclerView.ViewHolder(binding.root) {
        fun bind(order: Order) {
            val currencySymbol = "₦"

            binding.tvOrderId.text = "Order #${order.id}"
            binding.tvOrderStatus.text = order.status.uppercase(Locale.ROOT)
            binding.tvOrderDate.text = "Placed on: ${order.createdAt.substringBefore("T")}"
            binding.tvOrderPrice.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", order.totalPrice)}"

            binding.btnTrackOrder.setOnClickListener {
                onTrackClick(order)
            }
        }
    }
}
