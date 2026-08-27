function toggleMenu() {
    const nav = document.querySelector(".nav-links");
    if (nav) {
        nav.classList.toggle("show");
    }
}

// FOOD FILTER
function filterFood(category) {
    const cards = document.querySelectorAll(".food-card");
    cards.forEach(card => {
        if (category === "all" || card.dataset.category === category) {
            card.style.display = "block";
        } else {
            card.style.display = "none";
        }
    });
}

// GLOBAL ASYNC ADD TO CART / INCREASE QUANTITY
async function addToCart(id, button, reloadOnCart = false) {
    const isBtn = button && typeof button === "object" && button.nodeType === 1;
    let originalText = "";

    if (isBtn) {
        originalText = button.dataset.originalText || button.textContent;
        button.dataset.originalText = originalText;
        button.disabled = true;
        button.textContent = "...";
    }

    try {
        const response = await fetch("/cart/add", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id: id })
        });

        const result = await response.json();

        if (result.success) {
            if (reloadOnCart || window.location.pathname === "/cart") {
                window.location.reload();
                return;
            }

            if (isBtn) {
                button.textContent = "✓ Added";
                button.classList.add("btn-added");
                setTimeout(() => {
                    button.textContent = originalText || "+ Add";
                    button.classList.remove("btn-added");
                    button.disabled = false;
                }, 1200);
            } else {
                alert("Added to cart! 🍽️");
            }
        } else {
            if (isBtn) {
                button.textContent = "Try Again";
                button.disabled = false;
            } else {
                alert(result.message || "Unable to add item to cart.");
            }
        }
    } catch (error) {
        console.error("Cart add error:", error);
        if (isBtn) {
            button.textContent = "Error";
            button.disabled = false;
        } else {
            alert("Error connecting to server.");
        }
    }
}

// REDUCE QUANTITY
async function reduceFromCart(id, button) {
    const isBtn = button && typeof button === "object" && button.nodeType === 1;
    if (isBtn) {
        button.disabled = true;
        button.textContent = "...";
    }

    try {
        const response = await fetch("/cart/reduce", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id: id })
        });

        const result = await response.json();

        if (result.success) {
            window.location.reload();
        } else {
            alert(result.message || "Unable to update cart.");
            if (isBtn) {
                button.textContent = "−";
                button.disabled = false;
            }
        }
    } catch (error) {
        console.error("Cart reduce error:", error);
        alert("Error updating item quantity.");
        if (isBtn) {
            button.textContent = "−";
            button.disabled = false;
        }
    }
}

// REMOVE ITEM FROM CART
async function removeFromCart(id, button) {
    const isBtn = button && typeof button === "object" && button.nodeType === 1;
    if (isBtn) {
        button.disabled = true;
        button.textContent = "Removing...";
    }

    try {
        const response = await fetch("/cart/remove", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id: id })
        });

        const result = await response.json();

        if (result.success) {
            window.location.reload();
        } else {
            alert(result.message || "Unable to remove item.");
            if (isBtn) {
                button.textContent = "🗑️ Remove";
                button.disabled = false;
            }
        }
    } catch (error) {
        console.error("Cart remove error:", error);
        alert("Error removing item from cart.");
        if (isBtn) {
            button.textContent = "🗑️ Remove";
            button.disabled = false;
        }
    }
}

// CLEAR ALL ITEMS FROM CART
async function clearCart(button) {
    if (!confirm("Are you sure you want to clear your cart?")) {
        return;
    }

    const isBtn = button && typeof button === "object" && button.nodeType === 1;
    if (isBtn) {
        button.disabled = true;
        button.textContent = "Clearing...";
    }

    try {
        const response = await fetch("/cart/clear", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        });

        const result = await response.json();

        if (result.success) {
            window.location.reload();
        } else {
            alert(result.message || "Unable to clear cart.");
            if (isBtn) {
                button.textContent = "🗑️ Clear Cart";
                button.disabled = false;
            }
        }
    } catch (error) {
        console.error("Cart clear error:", error);
        alert("Error clearing cart.");
        if (isBtn) {
            button.textContent = "🗑️ Clear Cart";
            button.disabled = false;
        }
    }
}
