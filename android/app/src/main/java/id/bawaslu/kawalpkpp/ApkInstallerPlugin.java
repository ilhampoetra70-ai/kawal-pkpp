package id.bawaslu.kawalpkpp;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {

    private static final int MAX_REDIRECTS = 5;
    private static final int CONNECT_TIMEOUT_MS = 15_000;
    private static final int READ_TIMEOUT_MS = 30_000;

    private final AtomicBoolean isDownloading = new AtomicBoolean(false);
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile String lastDownloadedPath = null;

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String rawUrl = call.getString("url");
        if (rawUrl == null || rawUrl.trim().isEmpty()) {
            call.reject("URL unduhan APK tidak tersedia.");
            return;
        }
        String url = rawUrl.trim();
        if (!url.startsWith("https://github.com/") && !url.startsWith("https://objects.githubusercontent.com/")) {
            call.reject("Sumber unduhan APK tidak diizinkan.");
            return;
        }

        if (!isDownloading.compareAndSet(false, true)) {
            call.reject("Pengunduhan sedang berlangsung.");
            return;
        }

        String rawName = call.getString("fileName", "kawal-pkpp-update.apk");
        String safeName = sanitizeFileName(rawName);

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                Context context = getContext();
                File updatesDir = new File(context.getCacheDir(), "updates");
                if (!updatesDir.exists() && !updatesDir.mkdirs()) {
                    throw new IOException("Gagal membuat direktori cache pembaruan.");
                }

                File[] oldFiles = updatesDir.listFiles();
                if (oldFiles != null) {
                    for (File old : oldFiles) {
                        if (old.isFile() && old.getName().endsWith(".apk")) {
                            //noinspection ResultOfMethodCallIgnored
                            old.delete();
                        }
                    }
                }

                File targetFile = new File(updatesDir, safeName);
                File tempFile = new File(updatesDir, safeName + ".part");

                conn = openWithRedirects(url, 0);
                int status = conn.getResponseCode();
                if (status < 200 || status >= 300) {
                    throw new IOException("Server mengembalikan status HTTP " + status + ".");
                }

                long totalBytes = conn.getContentLengthLong();
                long downloadedBytes = 0L;
                long lastEmitTime = 0L;

                emitProgress(0, 0L, totalBytes, "downloading");

                try (
                    InputStream input = new BufferedInputStream(conn.getInputStream());
                    FileOutputStream output = new FileOutputStream(tempFile)
                ) {
                    byte[] buffer = new byte[16 * 1024];
                    int bytesRead;
                    while ((bytesRead = input.read(buffer)) != -1) {
                        output.write(buffer, 0, bytesRead);
                        downloadedBytes += bytesRead;

                        long now = System.currentTimeMillis();
                        if (now - lastEmitTime >= 120) {
                            int pct = totalBytes > 0
                                ? (int) Math.min(99, (downloadedBytes * 100L) / totalBytes)
                                : 0;
                            emitProgress(pct, downloadedBytes, totalBytes, "downloading");
                            lastEmitTime = now;
                        }
                    }
                    output.flush();
                }

                if (targetFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    targetFile.delete();
                }
                if (!tempFile.renameTo(targetFile)) {
                    throw new IOException("Gagal menyiapkan berkas APK hasil unduhan.");
                }

                lastDownloadedPath = targetFile.getAbsolutePath();
                emitProgress(100, downloadedBytes, totalBytes > 0 ? totalBytes : downloadedBytes, "downloading");
                launchInstaller(targetFile, call);
            } catch (Exception ex) {
                call.reject(ex.getMessage() != null ? ex.getMessage() : "Gagal mengunduh berkas APK.");
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
                isDownloading.set(false);
            }
        });
    }

    @PluginMethod
    public void installDownloaded(PluginCall call) {
        String requestedPath = call.getString("filePath");
        String path = (requestedPath != null && !requestedPath.trim().isEmpty())
            ? requestedPath.trim()
            : lastDownloadedPath;

        if (path == null || path.isEmpty()) {
            call.reject("Belum ada berkas APK yang selesai diunduh.");
            return;
        }

        try {
            Context context = getContext();
            File updatesDir = new File(context.getCacheDir(), "updates").getCanonicalFile();
            File apkFile = new File(path).getCanonicalFile();
            if (!apkFile.getPath().startsWith(updatesDir.getPath() + File.separator) || !apkFile.isFile()) {
                call.reject("Berkas APK unduhan tidak ditemukan atau sudah kedaluwarsa.");
                return;
            }
            launchInstaller(apkFile, call);
        } catch (Exception ex) {
            call.reject(ex.getMessage() != null ? ex.getMessage() : "Gagal membuka installer APK.");
        }
    }

    private void launchInstaller(File apkFile, PluginCall call) {
        if (getActivity() == null) {
            call.reject("Aktivitas Android tidak tersedia.");
            return;
        }

        getActivity().runOnUiThread(() -> {
            try {
                Context context = getContext();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !context.getPackageManager().canRequestPackageInstalls()) {
                    Intent permIntent = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + context.getPackageName())
                    );
                    permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    context.startActivity(permIntent);

                    emitProgress(100, apkFile.length(), apkFile.length(), "permission_required");
                    JSObject res = new JSObject();
                    res.put("status", "permission_required");
                    res.put("filePath", apkFile.getAbsolutePath());
                    call.resolve(res);
                    return;
                }

                Uri apkUri = FileProvider.getUriForFile(
                    context,
                    context.getPackageName() + ".fileprovider",
                    apkFile
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                context.startActivity(installIntent);

                emitProgress(100, apkFile.length(), apkFile.length(), "installing");
                JSObject res = new JSObject();
                res.put("status", "installing");
                res.put("filePath", apkFile.getAbsolutePath());
                call.resolve(res);
            } catch (Exception ex) {
                call.reject(ex.getMessage() != null ? ex.getMessage() : "Gagal meluncurkan installer Android.");
            }
        });
    }

    private HttpURLConnection openWithRedirects(String urlString, int depth) throws IOException {
        if (depth > MAX_REDIRECTS) {
            throw new IOException("Terlalu banyak pengalihan unduhan.");
        }
        URL url = URI.create(urlString).toURL();
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setInstanceFollowRedirects(false);
        conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
        conn.setReadTimeout(READ_TIMEOUT_MS);
        conn.setRequestProperty("User-Agent", "Kawal-PKPP-Android");
        conn.connect();

        int code = conn.getResponseCode();
        if (code == HttpURLConnection.HTTP_MOVED_PERM
            || code == HttpURLConnection.HTTP_MOVED_TEMP
            || code == HttpURLConnection.HTTP_SEE_OTHER
            || code == 307
            || code == 308) {
            String location = conn.getHeaderField("Location");
            conn.disconnect();
            if (location == null || location.trim().isEmpty()) {
                throw new IOException("URL pengalihan unduhan kosong.");
            }
            URI nextUri = URI.create(urlString).resolve(location);
            if (!"https".equalsIgnoreCase(nextUri.getScheme())) {
                throw new IOException("Pengalihan unduhan non-HTTPS ditolak.");
            }
            return openWithRedirects(nextUri.toString(), depth + 1);
        }
        return conn;
    }

    private void emitProgress(int percent, long downloadedBytes, long totalBytes, String phase) {
        JSObject data = new JSObject();
        data.put("percent", percent);
        data.put("downloadedBytes", downloadedBytes);
        data.put("totalBytes", totalBytes);
        data.put("phase", phase);
        notifyListeners("downloadProgress", data);
    }

    private static String sanitizeFileName(String rawName) {
        String cleaned = rawName == null ? "" : rawName.replaceAll("[^a-zA-Z0-9._-]", "");
        if (cleaned.isEmpty() || !cleaned.endsWith(".apk")) {
            return "kawal-pkpp-update.apk";
        }
        return cleaned;
    }
}
