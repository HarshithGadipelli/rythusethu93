# Global Codebase & Requirements Audit Scratchpad

## Audit Checklist

### 1. Smart Fill vs Guide Assistant
- [ ] Ensure "Smart Fill" is completely removed from FarmerDashboard.
- [ ] Ensure "Guided Assistant" is robust, omniscient, and omnipresent.

### 2. Omnipresent AI Assistant & Translation
- [ ] Verify `AIAssistant` is rendered globally (e.g., in App.jsx) so it's always available.
- [ ] Ensure Google Translate is completely replaced by `LangContext` (no google_translate_element).

### 3. User Forms & Backend Models Alignment
- **Register / Customer Form**:
  - [ ] Customer Type (individual vs business) and `requiresDailyDelivery` fields in Register.jsx
  - [ ] Do these exist in the User backend model?
- **Farmer Crop Addition**:
  - [ ] `farmLocation`, `location` (product location), `sameLocation` checkbox in FarmerDashboard.jsx.
  - [ ] Do `farmLocation` and `productLocation` exist in the `Crop` backend model?

### 4. Admin Agent Assignment & Delivery Routing
- [ ] Can admins assign agents to specific orders based on nearby locations? Check AdminDashboard.jsx and Order model.
- [ ] Agent routing system.

### 5. Daily Tips
- [ ] Farmer tips.
- [ ] Customer nutritional tips.
- [ ] Agent delivery tips.
- [ ] Admin management tips.

### 6. Code Errors / UI Bugs
- [ ] Any floating console errors or missing imports?
- [ ] Verify backend routes match frontend API calls.
