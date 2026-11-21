package com.neoxz.enterprise.dss.pay

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import com.reown.walletkit.client.Wallet
import com.reown.walletkit.client.WalletKit
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.web3j.crypto.ECKeyPair
import org.web3j.crypto.Hash
import org.web3j.crypto.Sign
import org.web3j.crypto.StructuredDataEncoder
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.LocalDate
import java.util.concurrent.TimeUnit

/**
 * Sovereign WalletConnect Pay integration wrapping Reown `WalletKit.Pay`.
 * Exposes `isPaymentLink`, `getPaymentOptions`, `getRequiredActions`, `signWalletRpcAction`,
 * `confirmPayment`, and `handleConfirmationResult` for `com.neoxz.enterprise.dss`.
 */
object SovereignWalletKitPayManager {

    val DEFAULT_CAIP10_ACCOUNTS: List<String> = buildSupportedAccounts(
        "0x81663091965aB42C1F094E18d3790B1C7f420001"
    )

    fun buildSupportedAccounts(walletAddress: String): List<String> = listOf(
        "eip155:1:$walletAddress",     // Ethereum Mainnet
        "eip155:137:$walletAddress",   // Polygon
        "eip155:42161:$walletAddress", // Arbitrum
        "eip155:10:$walletAddress",    // Optimism
        "eip155:8453:$walletAddress"   // Base
    )

    fun isPaymentLink(uri: String): Boolean {
        if (uri.isBlank()) return false
        return WalletKit.Pay.isPaymentLink(uri.trim())
    }

    suspend fun getPaymentOptions(
        paymentLink: String,
        walletAddress: String
    ): Result<Wallet.Model.PaymentOptionsResponse> {
        return getPaymentOptions(
            paymentLink = paymentLink,
            accounts = buildSupportedAccounts(walletAddress)
        )
    }

    suspend fun getPaymentOptions(
        paymentLink: String,
        accounts: List<String> = DEFAULT_CAIP10_ACCOUNTS
    ): Result<Wallet.Model.PaymentOptionsResponse> = withContext(Dispatchers.IO) {
        if (!isPaymentLink(paymentLink)) {
            return@withContext Result.failure(
                IllegalArgumentException("URI must be a valid WalletConnect Pay link.")
            )
        }
        WalletKit.Pay.getPaymentOptions(
            paymentLink = paymentLink.trim(),
            accounts = accounts
        )
    }

    suspend fun getRequiredActions(
        paymentId: String,
        optionId: String
    ): Result<List<Wallet.Model.RequiredAction>> = withContext(Dispatchers.IO) {
        WalletKit.Pay.getRequiredPaymentActions(
            Wallet.Params.RequiredPaymentActions(
                paymentId = paymentId,
                optionId = optionId
            )
        )
    }

    suspend fun confirmPayment(
        paymentId: String,
        optionId: String,
        data: List<String>,
        collectedData: List<Wallet.Model.CollectDataFieldResult>? = null
    ): Result<Wallet.Model.ConfirmPaymentResponse> = withContext(Dispatchers.IO) {
        WalletKit.Pay.confirmPayment(
            Wallet.Params.ConfirmPayment(
                paymentId = paymentId,
                optionId = optionId,
                data = data,
                collectedData = collectedData
            )
        )
    }

    fun handleConfirmationResult(
        response: Wallet.Model.ConfirmPaymentResponse,
        showSuccessScreen: (String, Long?) -> Unit,
        showErrorScreen: (String) -> Unit
    ) {
        when (response.status) {
            Wallet.Model.PaymentStatus.SUCCEEDED -> {
                showSuccessScreen("Payment completed successfully!", null)
            }
            Wallet.Model.PaymentStatus.PROCESSING -> {
                showSuccessScreen("Payment is being processed...", response.pollInMs)
            }
            Wallet.Model.PaymentStatus.FAILED -> {
                showErrorScreen("Payment failed. Please try again.")
            }
            Wallet.Model.PaymentStatus.EXPIRED -> {
                showErrorScreen("Payment link has expired.")
            }
            Wallet.Model.PaymentStatus.REQUIRES_ACTION -> {
                showErrorScreen("Additional action required.")
            }
        }
    }

    suspend fun executePaymentFlow(
        paymentLink: String,
        walletAddress: String,
        privateKey: ByteArray,
        optionSelector: (List<Wallet.Model.PaymentOption>) -> Wallet.Model.PaymentOption = { it.first() }
    ): Result<Wallet.Model.ConfirmPaymentResponse> {
        val optionsResponse = getPaymentOptions(paymentLink, walletAddress).getOrElse { return Result.failure(it) }
        if (optionsResponse.options.isEmpty()) {
            return Result.failure(IllegalStateException("No payment options available"))
        }

        val chosenOption = optionSelector(optionsResponse.options)
        val requiredActions = getRequiredActions(
            paymentId = optionsResponse.paymentId,
            optionId = chosenOption.id
        ).getOrElse { return Result.failure(it) }

        val data = requiredActions.map { action ->
            signWalletRpcAction(action.walletRpc, privateKey, walletAddress)
        }
        return confirmPayment(
            paymentId = optionsResponse.paymentId,
            optionId = chosenOption.id,
            data = data
        )
    }

    fun processPaymentOptionsResponse(
        response: Wallet.Model.PaymentOptionsResponse,
        showPaymentOptions: (List<Wallet.Model.PaymentOption>, Wallet.Model.PaymentInfo) -> Unit,
        showError: (String) -> Unit
    ) {
        if (response.options.isEmpty()) {
            showError("No payment options available")
            return
        }
        showPaymentOptions(response.options, response.info)
    }

    fun signWalletRpcAction(
        action: Wallet.Model.WalletRpcAction,
        privateKey: ByteArray,
        walletAddress: String
    ): String {
        return when (action.method) {
            "eth_signTypedData_v4" -> signTypedDataV4(action.params, privateKey, walletAddress)
            "personal_sign" -> personalSign(action.params, privateKey)
            else -> throw UnsupportedOperationException("Unsupported method: ${action.method}")
        }
    }

    fun signTypedDataV4(
        params: String,
        privateKey: ByteArray,
        walletAddress: String
    ): String {
        val paramsArray = JSONArray(params)
        val requestedAddress = paramsArray.getString(0)
        val typedData = paramsArray.getString(1)

        require(requestedAddress.equals(walletAddress, ignoreCase = true)) {
            "Requested address does not match wallet address"
        }

        val encoder = StructuredDataEncoder(typedData)
        val hash = encoder.hashStructuredData()
        val keyPair = ECKeyPair.create(privateKey)
        val signatureData = Sign.signMessage(hash, keyPair, false)

        val r = signatureData.r.toHexString()
        val s = signatureData.s.toHexString()
        val v = (signatureData.v[0].toInt() and 0xff).toString(16).padStart(2, '0')
        return "0x$r$s$v".lowercase()
    }

    fun personalSign(
        params: String,
        privateKey: ByteArray
    ): String {
        val paramsArray = JSONArray(params)
        val messageHex = paramsArray.getString(0)
        val messageBytes = messageHex.removePrefix("0x").hexToByteArray()

        val prefix = "\u0019Ethereum Signed Message:\n${messageBytes.size}"
        val prefixedMessage = prefix.toByteArray() + messageBytes

        val hash = Hash.sha3(prefixedMessage)
        val keyPair = ECKeyPair.create(privateKey)
        val signatureData = Sign.signMessage(hash, keyPair, false)

        val r = signatureData.r.toHexString()
        val s = signatureData.s.toHexString()
        val v = (signatureData.v[0].toInt() and 0xff).toString(16).padStart(2, '0')
        return "0x$r$s$v".lowercase()
    }

    fun formatPaymentAmount(amount: Wallet.Model.PaymentAmount): String {
        val value = amount.value.toBigDecimalOrNull() ?: return "${amount.value} ${amount.unit}"
        val decimals = amount.display?.decimals ?: 18

        val divisor = BigDecimal.TEN.pow(decimals)
        val formattedValue = value.divide(divisor, decimals, RoundingMode.HALF_UP)
            .stripTrailingZeros()
            .toPlainString()

        val symbol = amount.display?.assetSymbol ?: amount.unit
        return "$formattedValue $symbol"
    }

    fun formatExpiryTime(expiresAtMillis: Long): String {
        val now = System.currentTimeMillis()
        val remainingMillis = expiresAtMillis - now

        if (remainingMillis <= 0) return "Expired"

        val minutes = TimeUnit.MILLISECONDS.toMinutes(remainingMillis)
        val seconds = TimeUnit.MILLISECONDS.toSeconds(remainingMillis) % 60

        return when {
            minutes > 60 -> "${minutes / 60}h ${minutes % 60}m remaining"
            minutes > 0 -> "${minutes}m ${seconds}s remaining"
            else -> "${seconds}s remaining"
        }
    }

    fun validateDateInput(input: String): Boolean {
        val regex = Regex("""^\d{4}-\d{2}-\d{2}$""")
        if (!regex.matches(input)) return false

        return try {
            LocalDate.parse(input)
            true
        } catch (e: Exception) {
            false
        }
    }

    fun handlePaymentError(error: Throwable): String {
        return when (error) {
            is PaymentError.InvalidPaymentLink -> "Invalid payment link format"
            is PaymentError.PaymentExpired -> "This payment link has expired"
            is PaymentError.PaymentNotFound -> "Payment not found"
            is PaymentError.ComplianceFailed -> "Unable to process payment due to compliance requirements"
            is PaymentError.NetworkError -> "Network error. Please check your connection"
            else -> error.message ?: "An unexpected error occurred"
        }
    }

    private fun ByteArray.toHexString(): String = joinToString("") { "%02x".format(it) }
    private fun String.hexToByteArray(): ByteArray = chunked(2).map { it.toInt(16).toByte() }.toByteArray()
}

sealed class PaymentError : Exception() {
    data class InvalidPaymentLink(override val message: String) : PaymentError()
    data class PaymentExpired(override val message: String) : PaymentError()
    data class PaymentNotFound(override val message: String) : PaymentError()
    data class InvalidRequest(override val message: String) : PaymentError()
    data class ComplianceFailed(override val message: String) : PaymentError()
    data class NetworkError(override val message: String) : PaymentError()
    data class InternalError(override val message: String) : PaymentError()
}

/**
 * Unified URI entry-point router for QR scan, clipboard paste, and generic URI dispatchers.
 */
class WalletKitUriRouter(
    private val navigateToPaymentFlow: (String) -> Unit,
    private val handleWalletConnectUri: (String) -> Unit,
    private val handleGenericUri: (String) -> Unit,
    private val handleOtherUri: (String) -> Unit
) {
    fun handleUri(uri: String) {
        when {
            WalletKit.Pay.isPaymentLink(uri) -> {
                navigateToPaymentFlow(uri)
            }
            else -> handleOtherUri(uri)
        }
    }

    fun onQrCodeScanned(scannedUri: String) {
        if (WalletKit.Pay.isPaymentLink(scannedUri)) {
            navigateToPaymentFlow(scannedUri)
        } else {
            handleWalletConnectUri(scannedUri)
        }
    }

    fun onUriPasted(pastedUri: String) {
        if (WalletKit.Pay.isPaymentLink(pastedUri)) {
            navigateToPaymentFlow(pastedUri)
        } else {
            handleGenericUri(pastedUri)
        }
    }
}

/**
 * Activity deep-link handler routing incoming intents via `WalletKit.Pay.isPaymentLink`.
 */
abstract class SovereignPayActivity : ComponentActivity() {

    protected abstract fun navigateToPaymentFlow(uri: String)
    protected abstract fun handleDeepLink(uri: String)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        intent?.data?.toString()?.let { uri ->
            if (WalletKit.Pay.isPaymentLink(uri)) {
                navigateToPaymentFlow(uri)
            } else {
                handleDeepLink(uri)
            }
        }
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        intent?.data?.toString()?.let { uri ->
            if (WalletKit.Pay.isPaymentLink(uri)) {
                navigateToPaymentFlow(uri)
            } else {
                handleDeepLink(uri)
            }
        }
    }
}

enum class SovereignPaymentStatus {
    REQUIRES_ACTION,
    PROCESSING,
    SUCCEEDED,
    FAILED,
    EXPIRED
}

data class SovereignCollectDataAction(
    val url: String,
    val schema: String?
)

data class SovereignPaymentResultInfo(
    val txId: String,
    val formattedAmount: String,
    val symbol: String
)
