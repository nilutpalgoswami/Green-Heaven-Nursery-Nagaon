# Green Heaven Nursery – online store

React 19 + Vite + Tailwind 4. Amazon/Flipkart-style storefront (search, filters, product pages, cart,
checkout, order tracking) plus a seller dashboard.

## Run
```
npm install
cp .env.example .env.local   # then fill in VITE_UPI_VPA and VITE_SELLER_PASSCODE
npm run dev
```

## Routes (hash based, so the back button and shareable links work)
`#/` home · `#/search?q=&cat=&sort=` · `#/product/:id` · `#/cart` · `#/checkout` · `#/orders` · `#/order/:id` · `#/seller`

## Important: this is a front-end demo
Products, orders and the cart are saved in the browser (localStorage). That means:
* An order placed on a customer's phone is **not** visible on your phone. For real use you need a backend
  (e.g. Firebase/Supabase) for products, orders and seller login.
* The seller passcode is a client-side gate only; anyone reading the JS bundle can find it.
* Customers are told to confirm payment via WhatsApp/UTR; payments are verified manually by the seller.
