package com.didshub.app.ui.profile

import android.content.Intent
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.didshub.app.data.api.RetrofitClient
import com.didshub.app.data.local.SessionManager
import com.didshub.app.data.model.AddressRequest
import com.didshub.app.databinding.FragmentProfileBinding
import com.didshub.app.ui.auth.LoginActivity
import com.didshub.app.ui.orders.OrderAdapter
import com.didshub.app.ui.orders.OrderTrackingActivity
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

class ProfileFragment : Fragment() {

    private var _binding: FragmentProfileBinding? = null
    private val binding get() = _binding!!

    private lateinit var sessionManager: SessionManager
    private lateinit var orderAdapter: OrderAdapter

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentProfileBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        sessionManager = SessionManager(requireContext())
        setupRecyclerView()
        setupListeners()
        loadProfileData()
    }

    private fun setupRecyclerView() {
        orderAdapter = OrderAdapter { order ->
            val intent = Intent(requireContext(), OrderTrackingActivity::class.java).apply {
                putExtra("ORDER_ID", order.id)
            }
            startActivity(intent)
        }
        binding.rvOrderHistory.layoutManager = LinearLayoutManager(requireContext())
        binding.rvOrderHistory.adapter = orderAdapter
    }

    private fun setupListeners() {
        binding.btnLogout.setOnClickListener {
            performLogout()
        }

        binding.btnAddAddress.setOnClickListener {
            showAddAddressDialog()
        }
    }

    private fun loadProfileData() {
        viewLifecycleOwner.lifecycleScope.launch {
            val name = sessionManager.userName.first() ?: "Guest Customer"
            val email = sessionManager.userEmail.first() ?: "customer@didshub.com"
            binding.tvProfileName.text = name
            binding.tvProfileEmail.text = email
        }

        loadAddresses()
        loadOrderHistory()
    }

    private fun loadAddresses() {
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.getAddresses()
                if (response.isSuccessful && response.body() != null) {
                    val addressList = response.body()!!.data ?: emptyList()
                    val defaultAddress = addressList.find { it.isDefault } ?: addressList.firstOrNull()

                    if (defaultAddress != null) {
                        binding.tvAddressTitle.text = defaultAddress.title
                        binding.tvAddressBody.text = "${defaultAddress.street}, ${defaultAddress.city}, ${defaultAddress.state}, ${defaultAddress.country}"
                    } else {
                        binding.tvAddressTitle.text = "No Default Address"
                        binding.tvAddressBody.text = "Add shipping details below to place orders."
                    }
                }
            } catch (e: Exception) {
                // Ignore address load error
            }
        }
    }

    private fun loadOrderHistory() {
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.getOrders()
                if (response.isSuccessful && response.body() != null) {
                    val ordersList = response.body()!!.data ?: emptyList()
                    orderAdapter.updateOrders(ordersList)
                }
            } catch (e: Exception) {
                // Ignore order history error
            }
        }
    }

    private fun showAddAddressDialog() {
        val context = requireContext()
        val layout = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(50, 20, 50, 20)
        }

        val etTitle = EditText(context).apply { hint = "Title (e.g. Home, Office)" }
        val etStreet = EditText(context).apply { hint = "Street" }
        val etCity = EditText(context).apply { hint = "City" }
        val etState = EditText(context).apply { hint = "State" }
        val etZip = EditText(context).apply { hint = "Zip Code" }
        val etCountry = EditText(context).apply { hint = "Country" }
        val etPhone = EditText(context).apply { hint = "Phone Number" }

        layout.addView(etTitle)
        layout.addView(etStreet)
        layout.addView(etCity)
        layout.addView(etState)
        layout.addView(etZip)
        layout.addView(etCountry)
        layout.addView(etPhone)

        MaterialAlertDialogBuilder(context)
            .setTitle("Add New Address")
            .setView(layout)
            .setPositiveButton("Save") { dialog, _ ->
                val title = etTitle.text.toString().trim()
                val street = etStreet.text.toString().trim()
                val city = etCity.text.toString().trim()
                val state = etState.text.toString().trim()
                val zip = etZip.text.toString().trim()
                val country = etCountry.text.toString().trim()
                val phone = etPhone.text.toString().trim()

                if (title.isEmpty() || street.isEmpty() || city.isEmpty() || state.isEmpty() || zip.isEmpty() || country.isEmpty() || phone.isEmpty()) {
                    Toast.makeText(context, "All fields are required", Toast.LENGTH_SHORT).show()
                } else {
                    saveAddress(title, street, city, state, zip, country, phone)
                }
                dialog.dismiss()
            }
            .setNegativeButton("Cancel") { dialog, _ ->
                dialog.dismiss()
            }
            .show()
    }

    private fun saveAddress(title: String, street: String, city: String, state: String, zip: String, country: String, phone: String) {
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.addAddress(
                    AddressRequest(title, street, city, state, zip, country, phone, true)
                )
                if (response.isSuccessful && response.body()?.success == true) {
                    Toast.makeText(requireContext(), "Address Added Successfully!", Toast.LENGTH_SHORT).show()
                    loadAddresses()
                } else {
                    Toast.makeText(requireContext(), "Failed to add address", Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Network error: ${e.localizedMessage}", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun performLogout() {
        viewLifecycleOwner.lifecycleScope.launch {
            sessionManager.clearSession()
            Toast.makeText(requireContext(), "Logged Out Successfully", Toast.LENGTH_SHORT).show()
            val intent = Intent(requireActivity(), LoginActivity::class.java)
            startActivity(intent)
            requireActivity().finishAffinity()
        }
    }

    override fun onResume() {
        super.onResume()
        loadProfileData()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
