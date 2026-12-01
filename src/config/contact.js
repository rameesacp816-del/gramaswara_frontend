const contact = {
  phone: (import.meta.env.VITE_CONTACT_PHONE || "").trim(),
  email: (import.meta.env.VITE_CONTACT_EMAIL || "").trim(),
  address: (import.meta.env.VITE_CONTACT_ADDRESS || "").trim(),
  hours: (import.meta.env.VITE_CONTACT_HOURS || "").trim(),
};

export default contact;
