package com.didshub.app.ui.ai

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.didshub.app.data.api.RetrofitClient
import com.didshub.app.data.model.AIRequest
import com.didshub.app.data.model.ChatMessage
import com.didshub.app.databinding.FragmentAiAssistantBinding
import kotlinx.coroutines.launch

class AIAssistantFragment : Fragment() {

    private var _binding: FragmentAiAssistantBinding? = null
    private val binding get() = _binding!!

    private lateinit var chatAdapter: ChatAdapter

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentAiAssistantBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        setupChat()
        setupListeners()
    }

    private fun setupChat() {
        chatAdapter = ChatAdapter()
        binding.rvChat.layoutManager = LinearLayoutManager(requireContext()).apply {
            stackFromEnd = true
        }
        binding.rvChat.adapter = chatAdapter

        if (chatAdapter.itemCount == 0) {
            chatAdapter.addMessage(
                ChatMessage(
                    "Hello! I am your DIDSHub Sneaker Assistant. Ask me anything about matching sizes, shoe comparisons, colors, or trending styles!",
                    false
                )
            )
        }
    }

    private fun setupListeners() {
        binding.btnSend.setOnClickListener {
            sendMessage()
        }
    }

    private fun sendMessage() {
        val text = binding.etMessage.text.toString().trim()
        if (text.isEmpty()) return

        binding.etMessage.text.clear()

        chatAdapter.addMessage(ChatMessage(text, true))
        binding.rvChat.smoothScrollToPosition(chatAdapter.itemCount - 1)

        setLoading(true)

        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.askAI(AIRequest(text))
                if (response.isSuccessful && response.body() != null && response.body()!!.success) {
                    val aiResponseText = response.body()!!.data?.response ?: "I couldn't generate a recommendation right now."
                    chatAdapter.addMessage(ChatMessage(aiResponseText, false))
                } else {
                    val errorMessage = "Sorry, I encountered an error. Please try again."
                    chatAdapter.addMessage(ChatMessage(errorMessage, false))
                }
            } catch (e: Exception) {
                val failureMessage = "Network failure: ${e.localizedMessage}. Please check your connection."
                chatAdapter.addMessage(ChatMessage(failureMessage, false))
            } finally {
                setLoading(false)
                binding.rvChat.smoothScrollToPosition(chatAdapter.itemCount - 1)
            }
        }
    }

    private fun setLoading(isLoading: Boolean) {
        if (isLoading) {
            binding.progressAi.visibility = View.VISIBLE
            binding.btnSend.isEnabled = false
        } else {
            binding.progressAi.visibility = View.GONE
            binding.btnSend.isEnabled = true
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
