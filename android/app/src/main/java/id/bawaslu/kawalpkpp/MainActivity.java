package id.bawaslu.kawalpkpp;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean lastImeVisible = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(SystemBarsPlugin.class);
        registerPlugin(ApkInstallerPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        View content = findViewById(android.R.id.content);
        if (content != null) {
            content.setBackgroundColor(Color.parseColor("#F7F3EB"));
            ViewCompat.setOnApplyWindowInsetsListener(content, (v, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                        | WindowInsetsCompat.Type.displayCutout()
                );
                boolean imeVisible = windowInsets.isVisible(WindowInsetsCompat.Type.ime());
                // Capacitor 9 SystemBars sudah memberi padding IME pada decorView;
                // jangan tambahkan padding IME kedua kali di content agar tidak muncul ruang kosong.
                v.setPadding(bars.left, bars.top, bars.right, imeVisible ? 0 : bars.bottom);

                if (imeVisible != lastImeVisible) {
                    lastImeVisible = imeVisible;
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        final String js =
                            "document.documentElement.setAttribute('data-ime-open','"
                                + (imeVisible ? "true" : "false")
                                + "');";
                        getBridge().getWebView().post(() ->
                            getBridge().getWebView().evaluateJavascript(js, null)
                        );
                    }
                }
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(content);
        }

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(true);
            controller.setAppearanceLightNavigationBars(true);
        }
    }
}
