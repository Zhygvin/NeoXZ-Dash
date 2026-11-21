package com.neoxz.enterprise.dss.pay

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.reown.walletkit.client.Wallet
import com.reown.walletkit.client.WalletKit
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed interface PaymentUiState {
    data object Loading : PaymentUiState
    data class Options(
        val paymentInfo: Wallet.Model.PaymentInfo,
        val options: List<Wallet.Model.PaymentOption>
    ) : PaymentUiState
    data class WebViewDataCollection(val url: String) : PaymentUiState
    data class Processing(
        val message: String,
        val paymentInfo: Wallet.Model.PaymentInfo? = null
    ) : PaymentUiState
    data class Success(
        val message: String,
        val paymentInfo: Wallet.Model.PaymentInfo? = null
    ) : PaymentUiState
    data class Error(val message: String) : PaymentUiState
}

interface WalletRepository {
    fun getAccounts(): List<String>
    fun getAccountsAsCaip10(): List<String> = getAccounts()
    suspend fun signWalletRpcAction(action: Wallet.Model.WalletRpcAction): String
}

class SovereignWalletRepository(
    private val walletAddress: String,
    private val privateKey: ByteArray
) : WalletRepository {
    override fun getAccounts(): List<String> =
        SovereignWalletKitPayManager.buildSupportedAccounts(walletAddress)

    override suspend fun signWalletRpcAction(action: Wallet.Model.WalletRpcAction): String =
        SovereignWalletKitPayManager.signWalletRpcAction(action, privateKey, walletAddress)
}

class PaymentViewModel(
    private val walletRepository: WalletRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow<PaymentUiState>(PaymentUiState.Loading)
    val uiState: StateFlow<PaymentUiState> = _uiState.asStateFlow()

    private var currentPaymentId: String? = null
    private var selectedOptionId: String? = null
    private var lastPaymentLink: String? = null
    private var pendingActions: List<Wallet.Model.RequiredAction.WalletRpc> = emptyList()
    private var storedPaymentInfo: Wallet.Model.PaymentInfo? = null
    private var storedOptions: List<Wallet.Model.PaymentOption> = emptyList()

    fun loadPaymentOptions(paymentLink: String) {
        lastPaymentLink = paymentLink
        viewModelScope.launch {
            _uiState.value = PaymentUiState.Loading

            val accounts = walletRepository.getAccounts()

            WalletKit.Pay.getPaymentOptions(paymentLink, accounts)
                .onSuccess { response ->
                    currentPaymentId = response.paymentId
                    storedPaymentInfo = response.info
                    storedOptions = response.options

                    if (response.options.isEmpty()) {
                        _uiState.value = PaymentUiState.Error("No payment options available")
                    } else {
                        _uiState.value = PaymentUiState.Options(
                            paymentInfo = response.info,
                            options = response.options
                        )
                    }
                }
                .onFailure { error ->
                    _uiState.value = PaymentUiState.Error(
                        SovereignWalletKitPayManager.handlePaymentError(error)
                    )
                }
        }
    }

    fun selectPaymentOption(optionId: String) {
        val paymentId = currentPaymentId ?: return
        selectedOptionId = optionId

        val selectedOption = storedOptions.find { it.id == optionId }
        selectedOption?.collectData?.url?.let { url ->
            _uiState.value = PaymentUiState.WebViewDataCollection(url = url)
            return
        }

        proceedWithPaymentExecution(paymentId, optionId)
    }

    private fun proceedWithPaymentExecution(paymentId: String, optionId: String) {
        viewModelScope.launch {
            _uiState.value = PaymentUiState.Processing("Preparing payment...", storedPaymentInfo)

            WalletKit.Pay.getRequiredPaymentActions(
                Wallet.Params.RequiredPaymentActions(paymentId, optionId)
            )
                .onSuccess { actions ->
                    pendingActions = actions.filterIsInstance<Wallet.Model.RequiredAction.WalletRpc>()
                    executePayment()
                }
                .onFailure { error ->
                    _uiState.value = PaymentUiState.Error(
                        SovereignWalletKitPayManager.handlePaymentError(error)
                    )
                }
        }
    }

    private suspend fun executePayment() {
        val paymentId = currentPaymentId ?: return
        val optionId = selectedOptionId ?: return

        _uiState.value = PaymentUiState.Processing(
            message = "Confirming payment...",
            paymentInfo = storedPaymentInfo
        )

        try {
            val data = pendingActions.map { action ->
                walletRepository.signWalletRpcAction(action.action)
            }

            WalletKit.Pay.confirmPayment(
                Wallet.Params.ConfirmPayment(
                    paymentId = paymentId,
                    optionId = optionId,
                    data = data
                )
            )
                .onSuccess { response ->
                    when (response.status) {
                        Wallet.Model.PaymentStatus.SUCCEEDED,
                        Wallet.Model.PaymentStatus.PROCESSING -> {
                            _uiState.value = PaymentUiState.Success(
                                message = if (response.status == Wallet.Model.PaymentStatus.SUCCEEDED)
                                    "Payment completed!" else "Payment processing...",
                                paymentInfo = storedPaymentInfo
                            )
                        }
                        else -> {
                            _uiState.value = PaymentUiState.Error("Payment ${response.status.name.lowercase()}")
                        }
                    }
                }
                .onFailure { error ->
                    _uiState.value = PaymentUiState.Error(
                        SovereignWalletKitPayManager.handlePaymentError(error)
                    )
                }
        } catch (e: Exception) {
            _uiState.value = PaymentUiState.Error(
                SovereignWalletKitPayManager.handlePaymentError(e)
            )
        }
    }

    fun onWebViewComplete() {
        val paymentId = currentPaymentId ?: return
        val optionId = selectedOptionId ?: return
        proceedWithPaymentExecution(paymentId, optionId)
    }

    fun onWebViewError(error: String) {
        _uiState.value = PaymentUiState.Error(error)
    }

    fun retryLastPayment() {
        val link = lastPaymentLink ?: return
        loadPaymentOptions(link)
    }

    fun cancel() {
        currentPaymentId = null
        selectedOptionId = null
        pendingActions = emptyList()
        _uiState.value = PaymentUiState.Loading
    }
}

class PaymentFlowExample(
    private val walletRepository: WalletRepository
) {
    suspend fun processPayment(
        paymentLink: String,
        showOptionsAndGetSelection: suspend (List<Wallet.Model.PaymentOption>) -> Wallet.Model.PaymentOption = { it.first() },
        showDataCollectionWebView: suspend (String) -> Unit = {}
    ): Result<Wallet.Model.ConfirmPaymentResponse> = runCatching {
        val accounts = walletRepository.getAccountsAsCaip10()

        val optionsResponse = WalletKit.Pay.getPaymentOptions(paymentLink, accounts)
            .getOrThrow()

        val paymentId = optionsResponse.paymentId
        val selectedOption = showOptionsAndGetSelection(optionsResponse.options)

        selectedOption.collectData?.url?.let { url ->
            showDataCollectionWebView(url)
        }

        val actions = WalletKit.Pay.getRequiredPaymentActions(
            Wallet.Params.RequiredPaymentActions(paymentId, selectedOption.id)
        ).getOrThrow()

        val data = actions
            .filterIsInstance<Wallet.Model.RequiredAction.WalletRpc>()
            .map { walletRepository.signWalletRpcAction(it.action) }

        val confirmResponse = WalletKit.Pay.confirmPayment(
            Wallet.Params.ConfirmPayment(
                paymentId = paymentId,
                optionId = selectedOption.id,
                data = data
            )
        ).getOrThrow()

        when (confirmResponse.status) {
            Wallet.Model.PaymentStatus.SUCCEEDED -> confirmResponse
            Wallet.Model.PaymentStatus.PROCESSING -> {
                confirmResponse.pollInMs?.let { delay(it) }
                confirmResponse
            }
            else -> throw Exception("Payment ${confirmResponse.status}")
        }
    }
}
