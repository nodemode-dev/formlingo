package ai.nodemode.formlingo

import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

object Files {
    private const val SHARED_MAX = 20000
    private const val NAME_MAX = 120
    private const val SIZE_MAX = 50L * 1024 * 1024
    private val unsafe = Regex("[^A-Za-z0-9 ._()-]")
    private val unsafeOut = Regex("[\\p{Cntrl}/\\\\:*?\"<>|]")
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

    fun displayName(context: Context, uri: Uri): String? = runCatching {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) cursor.getString(0) else null
        }
    }.getOrNull() ?: uri.lastPathSegment?.substringAfterLast('/')

    fun inside(context: Context, path: String): File? {
        val file = runCatching { File(path).canonicalFile }.getOrNull() ?: return null
        val root = File(home(context), "FormLingo/Outbox").canonicalFile
        return file.takeIf { (it.isFile || it.isDirectory) && it.startsWith(root) && it != root }
    }

    fun saveName(given: String, fallback: String): String {
        val clean = unsafeOut.replace(given, "_").trim('.', ' ').ifEmpty { fallback }
        val ending = clean.substringAfterLast('.', "").let { if (it.length in 1..12) ".$it" else "" }
        return if (clean.length <= NAME_MAX) clean else clean.removeSuffix(ending).take(NAME_MAX - ending.length) + ending
    }

    fun mimeOf(name: String): String =
        MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase()) ?: "application/octet-stream"

    fun copyOut(context: Context, file: File, uri: Uri): Boolean = runCatching {
        context.contentResolver.openOutputStream(uri, "wt")?.use { out -> FileInputStream(file).use { it.copyTo(out) } } != null
    }.getOrDefault(false)

    class Copied(val done: Int, val of: Int, val name: String)

    fun copyTree(context: Context, from: File, tree: Uri): Copied {
        val of = from.walkTopDown().onEnter { !isLink(it) }.count { !it.isDirectory || isLink(it) }
        val resolver = context.contentResolver
        val top = runCatching {
            val root = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
            DocumentsContract.createDocument(resolver, root, DocumentsContract.Document.MIME_TYPE_DIR, freeName(from.name, childNames(context, tree)))
        }.getOrNull() ?: return Copied(0, of, from.name)
        var done = 0
        fun into(folder: File, parent: Uri) {
            for (child in folder.listFiles().orEmpty().filterNot(::isLink).sortedBy { it.name }) {
                val mime = if (child.isDirectory) DocumentsContract.Document.MIME_TYPE_DIR else mimeOf(child.name)
                val made = runCatching { DocumentsContract.createDocument(resolver, parent, mime, child.name) }.getOrNull() ?: continue
                if (child.isDirectory) into(child, made) else if (copyOut(context, child, made)) done++
            }
        }
        into(from, top)
        return Copied(done, of, displayName(context, top) ?: from.name)
    }

    private fun isLink(file: File): Boolean = java.nio.file.Files.isSymbolicLink(file.toPath())

    private fun childNames(context: Context, tree: Uri): Set<String> = runCatching {
        val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
        context.contentResolver.query(children, arrayOf(DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { cursor ->
            generateSequence { if (cursor.moveToNext()) cursor.getString(0).orEmpty() else null }.map { it.lowercase() }.toSet()
        }
    }.getOrNull().orEmpty()

    private fun freeName(name: String, taken: Set<String>): String {
        var free = name
        var n = 2
        while (free.lowercase() in taken) free = "$name (${n++})"
        return free
    }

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
