package com.didshub.app.ui.cart

import android.content.Intent
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.didshub.app.data.api.RetrofitClient
import com.didshub.app.data.model.UpdateCartRequest
import com.didshub.app.databinding.FragmentCartBinding
import com.didshub.app.ui.checkout.CheckoutActivity
import kotlinx.coroutines.launch
import java.util.Locale

class CartFragment : Fragment() {

    private var _binding: FragmentCartBinding? = null
    private val binding get() = _binding!!

    private lateinit var cartAdapter: CartAdapter
    private val deliveryFee = 2500.0

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentCartBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        setupRecyclerView()
        setupListeners()
        loadCart()
    }

    private fun setupRecyclerView() {
        cartAdapter = CartAdapter(
            onQuantityChanged = { item, newQty ->
                updateQuantity(item.id, newQty)
            },
            onRemoveItem = { item ->
                removeItem(item.id)
            }
        )
        binding.rvCartItems.layoutManager = LinearLayoutManager(requireContext())
        binding.rvCartItems.adapter = cartAdapter
    }

    private fun setupListeners() {
        binding.btnCheckout.setOnClickListener {
            startActivity(Intent(requireContext(), CheckoutActivity::class.java))
        }
    }

    private fun loadCart() {
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.getCart()
                if (response.isSuccessful && response.body() != null) {
                    val cartItems = response.body()!!.data ?: emptyList()
                    cartAdapter.updateItems(cartItems)
                    updateSummary(cartItems)
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Failed to load cart: ${e.localizedMessage}", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun updateSummary(items: List<com.didshub.app.data.model.CartItem>) {
        if (items.isEmpty()) {
            binding.layoutEmptyState.visibility = View.VISIBLE
            binding.rvCartItems.visibility = View.GONE
            binding.cardCheckoutSummary.visibility = View.GONE
            return
        }

        binding.layoutEmptyState.visibility = View.GONE
        binding.rvCartItems.visibility = View.VISIBLE
        binding.cardCheckoutSummary.visibility = View.VISIBLE

        var subtotal = 0.0
        for (item in items) {
            subtotal += item.lineTotal
        }
        val total = subtotal + deliveryFee

        val currencySymbol = "₦"
        binding.tvCartSubtotal.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", subtotal)}"
        binding.tvCartDelivery.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", deliveryFee)}"
        binding.tvCartTotal.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", total)}"
    }

    private fun updateQuantity(itemId: Int, newQty: Int) {
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.updateCartItem(itemId, UpdateCartRequest(newQty))
                if (response.isSuccessful) {
                    loadCart()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Quantity update failed", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun removeItem(itemId: Int) {
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.removeFromCart(itemId)
                if (response.isSuccessful) {
                    Toast.makeText(requireContext(), "Item removed", Toast.LENGTH_SHORT).show()
                    loadCart()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Removal failed", Toast.LENGTH_SHORT).show()
            }
        }
    }

    override fun onResume() {
        super.onResume()
        loadCart()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
