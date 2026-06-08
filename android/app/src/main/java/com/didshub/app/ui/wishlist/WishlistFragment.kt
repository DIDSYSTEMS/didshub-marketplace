package com.didshub.app.ui.wishlist

import android.content.Intent
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.GridLayoutManager
import com.didshub.app.data.api.RetrofitClient
import com.didshub.app.databinding.FragmentWishlistBinding
import com.didshub.app.ui.detail.ProductDetailActivity
import kotlinx.coroutines.launch

class WishlistFragment : Fragment() {

    private var _binding: FragmentWishlistBinding? = null
    private val binding get() = _binding!!

    private lateinit var wishlistAdapter: WishlistAdapter

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentWishlistBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        setupRecyclerView()
        loadWishlist()
    }

    private fun setupRecyclerView() {
        wishlistAdapter = WishlistAdapter(
            onItemClick = { item ->
                val intent = Intent(requireContext(), ProductDetailActivity::class.java).apply {
                    putExtra("PRODUCT_ID", item.productId)
                }
                startActivity(intent)
            },
            onRemoveClick = { item ->
                removeFromWishlist(item.id)
            }
        )
        binding.rvWishlist.layoutManager = GridLayoutManager(requireContext(), 2)
        binding.rvWishlist.adapter = wishlistAdapter
    }

    private fun loadWishlist() {
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.getWishlist()
                if (response.isSuccessful && response.body() != null) {
                    val wishlistItems = response.body()!!.data ?: emptyList()
                    wishlistAdapter.updateItems(wishlistItems)

                    if (wishlistItems.isEmpty()) {
                        binding.layoutEmptyState.visibility = View.VISIBLE
                        binding.rvWishlist.visibility = View.GONE
                    } else {
                        binding.layoutEmptyState.visibility = View.GONE
                        binding.rvWishlist.visibility = View.VISIBLE
                    }
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Failed to load wishlist: ${e.localizedMessage}", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun removeFromWishlist(itemId: Int) {
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.removeFromWishlist(itemId)
                if (response.isSuccessful) {
                    Toast.makeText(requireContext(), "Removed from Wishlist", Toast.LENGTH_SHORT).show()
                    loadWishlist()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Removal failed: ${e.localizedMessage}", Toast.LENGTH_SHORT).show()
            }
        }
    }

    override fun onResume() {
        super.onResume()
        loadWishlist()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
