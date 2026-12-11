function AppIcon({ icon: Icon, size = 18, className = "" }) {
    const classes = ["nexora-icon", className].filter(Boolean).join(" ");

    return (
        <Icon
            aria-hidden="true"
            className={classes}
            focusable="false"
            size={size}
            strokeWidth={1.75}
        />
    );
}

export default AppIcon;
