# Salon Booking Marketplace
A responsive, multi-vendor salon and grooming marketplace simulator. This project showcases advanced frontend logic without requiring a backend database, making it an excellent demonstration of single-page application (SPA) state management.

## 🚀 Features

- **Multi-Vendor Marketplace:** Dynamically renders salon cards natively generated from customized JSON structures.
- **Advanced Concurrency Algorithm:** 
  - Prevents double booking! By tracking staff schedules with an internal `busySlots` array.
  - Selecting multi-services (e.g. Haircut + Facial = 90 mins) actively calculates block lengths. It intelligently scans down the schedule and greyed out slots (`.status-busy`) if the target blocks overlap with an existing booking.
- **Dynamic Checkouts:** Uses dynamic arrays to combine total durations and calculate prices in real time.
- **Mock SPA Dashboard Routing:**
  - Includes a **Customer Dashboard** keeping track of booked appointments and their unique ID references.
  - Includes an **Owner Dashboard** parsing the active data structures displaying revenue and statistics.

## 🛠 Tech Stack
- **HTML5:** Semantic architecture leveraging native `date` pickers and Flexbox/CSS-grid targets.
- **CSS3:** Modern SaaS-driven styling incorporating CSS root variables (`Navy Blue` and `Slate Gray` aesthetics), sticky navigational items, hover-state scaling, glassmorphism, and responsive breakpoints bridging Desktop to iOS webview sizes.
- **Vanilla JavaScript:** ES6 logic handling `Array.reduce()`, `Array.filter()`, explicit Time formatting mathematics mitigating ISO offset bugs, and isolated state arrays.

## 👨‍💻 How it works (The Concurrency System)
When selecting multiple checkboxes (e.g., *Haircut* [30m] and *Beard Trim* [30m]), JS calculates `totalDuration = 60m`.
Since intervals are strictly 30m blocks, the `blocksNeeded = 2`. 
Before rendering the time-slots grid, a lookahead `for-loop` verifies if `slot[i]` AND `slot[i+1]` are vacant in the selected professional's `busySlots` cache. If blocked, the user is prevented from overlapping. Upon a successful transaction, the new timestamps are pushed onto that individual's array, globally blocking it for the entire application session.
