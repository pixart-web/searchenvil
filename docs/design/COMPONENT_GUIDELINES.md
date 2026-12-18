# Component guidelines

Reuse the existing buttons, inputs, badges and status primitives. The shell handles navigation, theme and runtime context. `AnvilDataTable` provides semantic headers, a scroll region and row density. Pages and audit history own their respective columns and data requests. Keep sorting scope visible in the control and keep server pagination intact.

`AnvilDialog` supports a standard dialog or a right inspector. Page detail is shared with the full route. Use genuine values and retain entry points for the full workflow. The development showcase is at `/dev/anvil` when running the desktop frontend in development.
