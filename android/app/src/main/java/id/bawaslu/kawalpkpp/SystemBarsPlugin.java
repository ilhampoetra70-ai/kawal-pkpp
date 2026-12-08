package id.bawaslu.kawalpkpp;

import android.app.Activity;
import android.graphics.Color;
import android.view.View;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SystemBars")
public class SystemBarsPlugin extends Plugin {

    @PluginMethod
    public void setTheme(PluginCall call) {
        boolean isDark = Boolean.TRUE.equals(call.getBoolean("isDark", false));
        String hex = call.getString("backgroundColor", isDark ? "#121721" : "#F7F3EB");

        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                int color = Color.parseColor(hex);
                Window window = activity.getWindow();
                View decorView = window.getDecorView();
                decorView.setBackgroundColor(color);

                View content = activity.findViewById(android.R.id.content);
                if (content != null) {
                    content.setBackgroundColor(color);
                }

                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
                if (controller != null) {
                    controller.setAppearanceLightStatusBars(!isDark);
                    controller.setAppearanceLightNavigationBars(!isDark);
                }
            } catch (IllegalArgumentException ignored) {
                // Abaikan jika format warna tidak valid
            }
            call.resolve();
        });
    }
}
