package com.girish.deepdivechess;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.review.ReviewInfo;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

@CapacitorPlugin(name="PlayRating")
public class PlayRating extends Plugin {
    private ReviewManager manager;
    private ReviewInfo info;

    @PluginMethod public void prepare(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            manager = ReviewManagerFactory.create(getContext());
            info = null;
            manager.requestReviewFlow().addOnCompleteListener(task -> {
                if (!task.isSuccessful()) { call.reject("Review unavailable"); return; }
                info = task.getResult();
                call.resolve();
            });
        });
    }

    @PluginMethod public void launch(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            ReviewInfo ready = info;
            info = null;
            if (ready == null || !getActivity().hasWindowFocus() || getActivity().isFinishing()) {
                call.resolve();
                return;
            }
            manager.launchReviewFlow(getActivity(), ready).addOnCompleteListener(task -> call.resolve());
        });
    }
}
