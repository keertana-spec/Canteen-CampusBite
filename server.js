require("dotenv").config();

const express = require("express");
const path = require("path");
const crypto = require("crypto");
const { createClient } = require("redis");
const Razorpay = require("razorpay");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));// Default variables available to all EJS pages
process.env.TZ = process.env.TZ || "Asia/Kolkata";

app.use((req, res, next) => {
    res.locals.title = "CampusBite";
    res.locals.description =
        "CampusBite college canteen food ordering";
    res.locals.formatDate = (date) => {
        if (!date) return "N/A";
        try {
            const d = new Date(date);
            if (isNaN(d.getTime())) return String(date);
            return d.toLocaleString("en-IN", {
                timeZone: process.env.TZ || "Asia/Kolkata",
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true
            });
        } catch (e) {
            return String(date);
        }
    };

    next();
});

const redis = createClient({
    url: process.env.REDIS_URL
});

redis.on("error", err => console.log("Redis Error:", err));

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

/* ---------------- FOOD DATA ---------------- */

const foods = [
    {
        id: "dosa",
        name: "Masala Dosa",
        category: "Breakfast",
        price: 60,
        image: "/images/dosa.jpg",
        description: "Crispy golden dosa with potato masala, sambar and chutney.",
        rating: 4.8,
        time: "5-10 mins"
    },

    {
        id: "biryani",
        name: "Chicken Biryani",
        category: "Fast Food",
        price: 120,
        image: "/images/biryani.jpg",
        description: "Aromatic biryani served with flavorful rice and spices.",
        rating: 4.9,
        time: "10-15 mins"
    },

    {
        id: "burger",
        name: "Campus Special Burger",
        category: "Fast Food",
        price: 90,
        image: "/images/burger.jpg",
        description: "Crispy patty burger with fresh vegetables and special sauce.",
        rating: 4.7,
        time: "8-10 mins"
    },

    {
        id: "pizza",
        name: "Cheese Pizza",
        category: "Fast Food",
        price: 110,
        image: "/images/pizza.jpg",
        description: "Cheesy pizza with a crispy crust and delicious toppings.",
        rating: 4.8,
        time: "10-15 mins"
    },

    {
        id: "juice",
        name: "Fresh Fruit Juice",
        category: "Beverages",
        price: 40,
        image: "/images/juice.jpg",
        description: "Refreshing chilled fruit juice prepared fresh.",
        rating: 4.6,
        time: "3 mins"
    },

    {
        id: "idli",
        name: "Idli Sambar",
        category: "Breakfast",
        price: 45,
        image: "/images/idli.jpg",
        description: "Soft steamed idlis served with hot sambar.",
        rating: 4.7,
        time: "5 mins"
    },

    {
        id: "vada",
        name: "Medu Vada",
        category: "Breakfast",
        price: 40,
        image: "/images/vada.jpg",
        description: "Crispy South Indian medu vada with chutney.",
        rating: 4.8,
        time: "7 mins"
    },

    {
        id: "coffee",
        name: "Filter Coffee",
        category: "Beverages",
        price: 25,
        image: "/images/coffee.jpg",
        description: "Authentic South Indian filter coffee.",
        rating: 4.9,
        time: "3 mins"
    },

    {
        id: "pongal",
        name: "Ven Pongal",
        category: "Breakfast",
        price: 50,
        image: "/images/pongal.jpg",
        description: "Creamy South Indian pongal seasoned with pepper and ghee.",
        rating: 4.9,
        time: "8 mins"
    }
];

/* ---------------- HOME ---------------- */

app.get("/", async (req, res) => {

    res.render("home", {
        title: "CampusBite - College Canteen Food Ordering",
        description:
            "Order fresh college canteen food online with CampusBite. Fast pickup, easy ordering and secure online payments.",
        foods
    });
});

/* ---------------- MENU ---------------- */

app.get("/menu", (req, res) => {

    const category = req.query.category;

    let list = foods;

    if (category) {
        list = foods.filter(
            food =>
                food.category.toLowerCase() ===
                category.toLowerCase()
        );
    }

    res.render("menu", {
        title: "CampusBite Menu - Order College Canteen Food",
        description:
            "Browse breakfast, snacks, beverages and fast food from your college canteen.",
        foods: list,
        category
    });
});

/* ---------------- FOOD DETAILS ---------------- */

app.get("/food/:id", (req, res) => {

    const food = foods.find(x => x.id === req.params.id);

    if (!food) {
        return res.status(404).send("Food not found");
    }

    res.render("food", {
        title: `${food.name} | CampusBite`,
        description: food.description,
        food
    });
});

/* ---------------- CART ---------------- */

app.get("/cart", async (req, res) => {

    const cart = await redis.get("cart:demo");

    const items = cart ? JSON.parse(cart) : [];

    let total = 0;

    items.forEach(item => {
        total += item.price * item.quantity;
    });

    res.render("cart", {
        title: "Your Cart | CampusBite",
        items,
        total
    });
});

app.post("/cart/add", async (req, res) => {

    try {

        const food = foods.find(
            x => x.id === req.body.id
        );

        if (!food) {
            return res.status(404).json({
                success: false,
                message: "Food not found"
            });
        }

        const cartData = await redis.get("cart:demo");

        const cart = cartData
            ? JSON.parse(cartData)
            : [];

        const existing = cart.find(
            item => item.id === food.id
        );

        if (existing) {

            existing.quantity += 1;

        } else {

            cart.push({
                id: food.id,
                name: food.name,
                price: food.price,
                image: food.image,
                quantity: 1
            });

        }

        await redis.set(
            "cart:demo",
            JSON.stringify(cart)
        );

        res.json({
            success: true,
            message: "Added to cart"
        });

    } catch (error) {

        console.error("Cart error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to add item"
        });

    }

});

app.post("/cart/reduce", async (req, res) => {
    try {
        const { id } = req.body;
        const cartData = await redis.get("cart:demo");
        let cart = cartData ? JSON.parse(cartData) : [];

        const existing = cart.find(item => item.id === id);
        if (existing) {
            existing.quantity -= 1;
            if (existing.quantity <= 0) {
                cart = cart.filter(item => item.id !== id);
            }
            await redis.set("cart:demo", JSON.stringify(cart));
            return res.json({
                success: true,
                message: "Cart updated",
                cart
            });
        }

        res.status(404).json({
            success: false,
            message: "Item not in cart"
        });
    } catch (error) {
        console.error("Cart reduce error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to reduce item quantity"
        });
    }
});

app.post("/cart/remove", async (req, res) => {
    try {
        const { id } = req.body;
        const cartData = await redis.get("cart:demo");
        let cart = cartData ? JSON.parse(cartData) : [];

        cart = cart.filter(item => item.id !== id);
        await redis.set("cart:demo", JSON.stringify(cart));

        res.json({
            success: true,
            message: "Item removed from cart",
            cart
        });
    } catch (error) {
        console.error("Cart remove error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to remove item"
        });
    }
});

app.post("/cart/clear", async (req, res) => {
    try {
        await redis.del("cart:demo");
        res.json({
            success: true,
            message: "Cart cleared"
        });
    } catch (error) {
        console.error("Cart clear error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to clear cart"
        });
    }
});

/* ---------------- CHECKOUT ---------------- */

app.get("/checkout", async (req, res) => {

    const cartData = await redis.get("cart:demo");

    const items = cartData ? JSON.parse(cartData) : [];

    let subtotal = 0;

    items.forEach(item => {
        subtotal += item.price * item.quantity;
    });

    const gst = subtotal * 0.05;
    const platformFee = 5;
    const total = subtotal + gst + platformFee;

    res.render("checkout", {
        title: "Checkout | CampusBite",
        items,
        subtotal,
        gst,
        platformFee,
        total,
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || ""
    });
});

/* ---------------- RAZORPAY ORDER ---------------- */

app.post("/payment/create-order", async (req, res) => {
    try {
        const { phone } = req.body;
        const cleanPhone = phone ? String(phone).trim() : "";
        if (!/^\d{10}$/.test(cleanPhone)) {
            return res.status(400).json({
                error: "Please enter a valid 10-digit phone number."
            });
        }

        const amount = Math.round(Number(req.body.amount) * 100);

        const isRealKey =
            process.env.RAZORPAY_KEY_ID &&
            !process.env.RAZORPAY_KEY_ID.includes("YOUR_RAZORPAY_KEY") &&
            process.env.RAZORPAY_KEY_SECRET &&
            !process.env.RAZORPAY_KEY_SECRET.includes("YOUR_RAZORPAY_KEY");

        if (isRealKey) {
            try {
                const order = await razorpay.orders.create({
                    amount,
                    currency: "INR",
                    receipt: "CB_" + Date.now(),
                    payment_capture: 1
                });
                return res.json(order);
            } catch (err) {
                console.warn("Razorpay API call failed, falling back to demo order:", err.message || err);
            }
        }

        // Demo / Mock Order Mode for local development
        const mockOrder = {
            id: "order_demo_" + Date.now(),
            amount: amount,
            currency: "INR",
            receipt: "CB_DEMO_" + Date.now(),
            status: "created",
            isDemo: true
        };

        res.json(mockOrder);

    } catch (error) {
        console.error("Create payment order error:", error);
        res.status(500).json({
            error: "Unable to create payment order"
        });
    }
});

/* ---------------- PAYMENT VERIFY ---------------- */

app.post("/payment/verify", async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            name,
            studentId,
            phone,
            pickupCounter
        } = req.body;

        const isDemo =
            (razorpay_order_id && razorpay_order_id.startsWith("order_demo_")) ||
            !process.env.RAZORPAY_KEY_SECRET ||
            process.env.RAZORPAY_KEY_SECRET.includes("YOUR_RAZORPAY_KEY");

        if (!isDemo) {
            const body = razorpay_order_id + "|" + razorpay_payment_id;
            const expectedSignature = crypto
                .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
                .update(body)
                .digest("hex");

            if (expectedSignature !== razorpay_signature) {
                return res.status(400).json({
                    success: false,
                    message: "Payment verification failed"
                });
            }
        }

        const cartData = await redis.get("cart:demo");
        const items = cartData ? JSON.parse(cartData) : [];

        const orderId = "CB-" + Math.floor(1000 + Math.random() * 9000);

        const order = {
            id: orderId,
            orderId: orderId,
            razorpayOrderId: razorpay_order_id || ("order_demo_" + Date.now()),
            paymentId: razorpay_payment_id || ("pay_demo_" + Date.now()),
            student: name || studentId || "Student",
            studentId: studentId || "",
            phone: phone || "",
            pickupCounter: pickupCounter || "Counter A",
            items: items,
            status: "Preparing",
            createdAt: new Date().toISOString()
        };

        await redis.set(`order:${orderId}`, JSON.stringify(order));
        await redis.del("cart:demo");

        res.json({
            success: true,
            orderId
        });
    } catch (error) {
        console.error("Payment verify error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to process payment"
        });
    }
});

/* ---------------- HELPER: GET ORDER ---------------- */

async function getOrder(keyOrId) {
    if (!keyOrId) return null;
    const cleanId = String(keyOrId).trim().replace(/^#/, "");
    const key = cleanId.startsWith("order:") ? cleanId : `order:${cleanId}`;
    try {
        const type = await redis.type(key);
        if (type === "string") {
            const raw = await redis.get(key);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return {
                id: parsed.id || parsed.orderId || key.replace("order:", ""),
                status: parsed.status || "PLACED",
                paymentId: parsed.paymentId || "N/A",
                createdAt: parsed.createdAt || new Date().toISOString(),
                ...parsed
            };
        } else if (type === "hash") {
            const data = await redis.hGetAll(key);
            if (!data || Object.keys(data).length === 0) return null;
            const orderId = data.orderId || data.id || key.replace("order:", "");
            let createdAt = data.createdAt;
            if (!createdAt) {
                if (/^\d{10,13}$/.test(orderId)) {
                    createdAt = new Date(Number(orderId)).toISOString();
                } else {
                    createdAt = new Date().toISOString();
                }
            }
            return {
                id: orderId,
                orderId: orderId,
                status: data.status || "PLACED",
                paymentId: data.paymentId || "N/A",
                createdAt: createdAt,
                item: data.item,
                quantity: data.quantity,
                student: data.student,
                ...data
            };
        }
        return null;
    } catch (err) {
        console.error(`Error reading order for key "${key}":`, err);
        return null;
    }
}

/* ---------------- ORDER SUCCESS ---------------- */

app.get("/order-success/:id", async (req, res) => {
    const order = await getOrder(req.params.id);
    res.render("success", {
        title: "Order Placed Successfully | CampusBite",
        order
    });
});

/* ---------------- TRACK ORDER ---------------- */

app.get("/track/:id", async (req, res) => {
    const order = await getOrder(req.params.id);
    res.render("order-status", {
        title: "Track Your CampusBite Order",
        order,
        orderId: req.params.id,
        searched: true
    });
});

/* ---------------- MY ORDERS ---------------- */

app.get("/orders", async (req, res) => {
    try {
        const keys = await redis.keys("order:*");
        const orders = [];
        for (const key of keys) {
            const order = await getOrder(key);
            if (order) {
                orders.push(order);
            }
        }
        orders.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        res.render("orders", {
            title: "My Orders | CampusBite",
            orders
        });
    } catch (error) {
        console.error("Orders error:", error);
        res.render("orders", {
            title: "My Orders | CampusBite",
            orders: []
        });
    }
});
/* ---------------- LOGIN ---------------- */

app.get("/login", (req, res) => {
    res.render("login", {
        title: "Login | CampusBite",
        error: null
    });
});

app.post("/login", async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.render("login", {
                title: "Login | CampusBite",
                error: "Please enter your login details."
            });
        }

        const emailKey = `user:email:${identifier.toLowerCase()}`;
        const studentKey = `user:student:${identifier}`;

        let userData = await redis.get(emailKey);

        if (!userData) {
            userData = await redis.get(studentKey);
        }

        if (!userData) {
            return res.render("login", {
                title: "Login | CampusBite",
                error: "Account not found. Please register first."
            });
        }

        const user = JSON.parse(userData);

        const passwordHash = crypto
            .createHash("sha256")
            .update(password)
            .digest("hex");

        if (passwordHash !== user.password) {
            return res.render("login", {
                title: "Login | CampusBite",
                error: "Incorrect password."
            });
        }

        res.redirect("/");

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).send("Login failed.");
    }
});


/* ---------------- REGISTER ---------------- */

app.get("/register", (req, res) => {
    res.render("register", {
        title: "Register | CampusBite",
        error: null
    });
});

app.post("/register", async (req, res) => {
    try {
        const {
            name,
            studentId,
            email,
            phone,
            password
        } = req.body;

        if (
            !name ||
            !studentId ||
            !email ||
            !phone ||
            !password
        ) {
            return res.render("register", {
                title: "Register | CampusBite",
                error: "Please fill in all fields."
            });
        }

        const cleanPhone = phone ? String(phone).trim() : "";
        if (!/^\d{10}$/.test(cleanPhone)) {
            return res.render("register", {
                title: "Register | CampusBite",
                error: "Please enter a valid 10-digit phone number."
            });
        }

        if (password.length < 6) {
            return res.render("register", {
                title: "Register | CampusBite",
                error: "Password must contain at least 6 characters."
            });
        }

        const existingEmail =
            await redis.get(`user:email:${email.toLowerCase()}`);

        if (existingEmail) {
            return res.render("register", {
                title: "Register | CampusBite",
                error: "An account with this email already exists."
            });
        }

        const existingStudent =
            await redis.get(`user:student:${studentId}`);

        if (existingStudent) {
            return res.render("register", {
                title: "Register | CampusBite",
                error: "This Student ID is already registered."
            });
        }

        const passwordHash = crypto
            .createHash("sha256")
            .update(password)
            .digest("hex");

        const user = {
            name,
            studentId,
            email: email.toLowerCase(),
            phone,
            password: passwordHash,
            createdAt: new Date().toISOString()
        };

        await redis.set(
            `user:email:${email.toLowerCase()}`,
            JSON.stringify(user)
        );

        await redis.set(
            `user:student:${studentId}`,
            JSON.stringify(user)
        );

        res.redirect("/login");

    } catch (error) {
        console.error("Register error:", error);

        res.status(500).send("Registration failed.");
    }
});


/* ---------------- ORDER STATUS ---------------- */

app.get("/order-status", async (req, res) => {
    const orderId = req.query.orderId ? req.query.orderId.trim() : "";
    if (!orderId) {
        return res.render("order-status", {
            title: "Track Order | CampusBite",
            order: null,
            orderId: "",
            searched: false
        });
    }

    const order = await getOrder(orderId);

    res.render("order-status", {
        title: "Track Order | CampusBite",
        order,
        orderId,
        searched: true
    });
});
/* ---------------- SERVER ---------------- */

async function startServer() {

    await redis.connect();

    console.log("Redis connected");

    app.listen(process.env.PORT || 3000, () => {

        console.log(
            `CampusBite running at http://localhost:${process.env.PORT || 3000}`
        );

    });
}

startServer();
