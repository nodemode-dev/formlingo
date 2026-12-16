package ai.nodemode.formlingo

import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import java.io.File
import java.io.FileOutputStream

object Files {
    private const val SHARED_MAX = 20000
    private const val NAME_MAX = 120
    private const val SIZE_MAX = 50L * 1024 * 1024
    private val unsafe = Regex("[^A-Za-z0-9 ._()-]")
    private val opens = setOf("txt", "md", "srt", "vtt", "pdf", "docx", "png", "jpg", "jpeg", "webp")

    fun home(context: Context): File = context.filesDir.canonicalFile

    fun sharedText(intent: Intent?): String? {
        if (intent == null || intent.action != Intent.ACTION_SEND || intent.type?.startsWith("text/") != true) return null
        if (stream(intent) != null) return null
        val text = intent.getStringExtra(Intent.EXTRA_TEXT)?.trim().orEmpty()
        return text.takeIf { it.isNotEmpty() }?.take(SHARED_MAX)
    }

    private fun stream(intent: Intent): Uri? = intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)

    fun sharedFile(intent: Intent?): Uri? = when (intent?.action) {
        Intent.ACTION_VIEW -> intent.data
        Intent.ACTION_SEND -> stream(intent)
        else -> null
    }

    private fun displayName(context: Context, uri: Uri): String? = runCatching {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) cursor.getString(0) else null
        }
    }.getOrNull() ?: uri.lastPathSegment?.substringAfterLast('/')

    fun bringIn(context: Context, uri: Uri): File? = runCatching {
        if (uri.scheme != ContentResolver.SCHEME_CONTENT) return null
        val given = displayName(context, uri)?.let { unsafe.replace(it, "_").trim('.', ' ') }.orEmpty().take(NAME_MAX)
        val typed = context.contentResolver.getType(uri)?.let { MimeTypeMap.getSingleton().getExtensionFromMimeType(it) }
        val ext = given.substringAfterLast('.', "").lowercase().takeIf { it in opens } ?: typed?.lowercase()?.takeIf { it in opens } ?: return null
        val stem = given.substringBeforeLast('.').ifEmpty { "Shared" }
        val inbox = File(home(context), "FormLingo/Inbox").apply { mkdirs() }
        var target = File(inbox, "$stem.$ext")
        var n = 2
        while (target.exists()) target = File(inbox, "$stem ($n).$ext").also { n++ }
        val copied = context.contentResolver.openInputStream(uri)?.use { input ->
            FileOutputStream(target).use { out ->
                val buffer = ByteArray(64 * 1024)
                var total = 0L
                while (true) {
                    val read = input.read(buffer)
                    if (read < 0) break
                    total += read
                    if (total > SIZE_MAX) return@use false
                    out.write(buffer, 0, read)
                }
                true
            }
        } ?: false
        if (!copied) {
            target.delete()
            return null
        }
        target
    }.getOrNull()
}
