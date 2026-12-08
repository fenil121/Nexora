export function notifyCartUpdated() {
    window.dispatchEvent(new Event("nexora-cart-updated"));
}
