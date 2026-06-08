package com.didshub.app.ui.orders

import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.didshub.app.R
import com.didshub.app.data.api.RetrofitClient
import com.didshub.app.data.model.Order
import com.didshub.app.databinding.ActivityOrderTrackingBinding
import kotlinx.coroutines.launch
import java.util.Locale

class OrderTrackingActivity : AppCompatActivity() {

    private lateinit var binding: ActivityOrderTrackingBinding
    private var orderId: Int = -1

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityOrderTrackingBinding.inflate(layoutInflater)
        setContentView(binding.root)

        orderId = intent.getIntExtra("ORDER_ID", -1)
        if (orderId == -1) {
            Toast.makeText(this, "Order not found", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        binding.btnTrackBack.setOnClickListener { finish() }

        loadOrderDetails()
    }

    private fun loadOrderDetails() {
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.getOrderById(orderId)
                if (response.isSuccessful && response.body() != null && response.body()!!.data != null) {
                    val order = response.body()!!.data!!
                    bindOrderTracking(order)
                } else {
                    Toast.makeText(this@OrderTrackingActivity, "Failed to load details", Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(this@OrderTrackingActivity, "Error: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun bindOrderTracking(order: Order) {
        binding.tvTrackTitle.text = "Track Order #${order.id}"
        binding.tvStatusTitle.text = "STATUS: ${order.status.uppercase(Locale.ROOT)}"

        binding.tvCarrierInfo.text = "Courier: ${order.courierName ?: "Pending Dispatch"}"
        binding.tvTrackingNumber.text = "Tracking: ${order.trackingNumber ?: "TBA"}"
        binding.tvShippingAddress.text = "Address: ${order.street ?: ""}, ${order.city ?: ""}, ${order.state ?: ""}, ${order.country ?: ""}"

        updateStepper(order.status.lowercase(Locale.ROOT))

        renderOrderItems(order)
    }

    private fun updateStepper(status: String) {
        val activeColor = ContextCompat.getColor(this, R.color.colorSecondary)
        val inactiveColor = ContextCompat.getColor(this, R.color.dividerColor)

        binding.lineStep1.setBackgroundColor(inactiveColor)
        binding.lineStep2.setBackgroundColor(inactiveColor)
        binding.lineStep3.setBackgroundColor(inactiveColor)

        binding.imgStepPlaced.setColorFilter(inactiveColor)
        binding.imgStepProcessing.setColorFilter(inactiveColor)
        binding.imgStepShipped.setColorFilter(inactiveColor)
        binding.imgStepDelivered.setColorFilter(inactiveColor)

        when (status) {
            "pending", "placed" -> {
                binding.imgStepPlaced.setColorFilter(activeColor)
                binding.tvStepPlaced.text = "Placed - Completed"
                binding.tvStepPlaced.setTextColor(ContextCompat.getColor(this, R.color.textPrimary))
            }
            "processing" -> {
                binding.imgStepPlaced.setColorFilter(activeColor)
                binding.lineStep1.setBackgroundColor(activeColor)
                binding.imgStepProcessing.setColorFilter(activeColor)

                binding.tvStepPlaced.text = "Placed - Completed"
                binding.tvStepProcessing.text = "Processing - Completed"
                binding.tvStepProcessing.setTextColor(ContextCompat.getColor(this, R.color.textPrimary))
            }
            "shipped" -> {
                binding.imgStepPlaced.setColorFilter(activeColor)
                binding.lineStep1.setBackgroundColor(activeColor)
                binding.imgStepProcessing.setColorFilter(activeColor)
                binding.lineStep2.setBackgroundColor(activeColor)
                binding.imgStepShipped.setColorFilter(activeColor)

                binding.tvStepPlaced.text = "Placed - Completed"
                binding.tvStepProcessing.text = "Processing - Completed"
                binding.tvStepShipped.text = "Shipped - In Transit"
                binding.tvStepShipped.setTextColor(ContextCompat.getColor(this, R.color.textPrimary))
            }
            "delivered" -> {
                binding.imgStepPlaced.setColorFilter(activeColor)
                binding.lineStep1.setBackgroundColor(activeColor)
                binding.imgStepProcessing.setColorFilter(activeColor)
                binding.lineStep2.setBackgroundColor(activeColor)
                binding.imgStepShipped.setColorFilter(activeColor)
                binding.lineStep3.setBackgroundColor(activeColor)
                binding.imgStepDelivered.setColorFilter(activeColor)

                binding.tvStepPlaced.text = "Placed - Completed"
                binding.tvStepProcessing.text = "Processing - Completed"
                binding.tvStepShipped.text = "Shipped - Completed"
                binding.tvStepDelivered.text = "Delivered - Completed"
                binding.tvStepDelivered.setTextColor(ContextCompat.getColor(this, R.color.textPrimary))
            }
        }
    }

    private fun renderOrderItems(order: Order) {
        val itemsList = order.items ?: emptyList()
        binding.rvTrackItems.layoutManager = androidx.recyclerview.widget.LinearLayoutManager(this)
        binding.rvTrackItems.adapter = object : androidx.recyclerview.widget.RecyclerView.Adapter<TrackItemViewHolder>() {
            override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): TrackItemViewHolder {
                val view = android.view.LayoutInflater.from(parent.context).inflate(android.R.layout.simple_list_item_2, parent, false)
                return TrackItemViewHolder(view)
            }
            override fun onBindViewHolder(holder: TrackItemViewHolder, position: Int) {
                val item = itemsList[position]
                holder.text1.text = "${item.name} (${item.size} / ${item.color})"
                holder.text2.text = "Qty: ${item.quantity} | Price: ₦${String.format("%,.0f", item.price)}"
            }
            override fun getItemCount(): Int = itemsList.size
        }
    }

    class TrackItemViewHolder(view: View) : androidx.recyclerview.widget.RecyclerView.ViewHolder(view) {
        val text1: TextView = view.findViewById(android.R.id.text1)
        val text2: TextView = view.findViewById(android.R.id.text2)
    }
}
