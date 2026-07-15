(function () {
  const script = document.currentScript;
  const slug = script.getAttribute("data-slug");
  if (!slug) {
    console.error("Zendesk Clone: data-slug attribute is required");
    return;
  }

  const container = document.createElement("div");
  container.id = "zendesk-clone-widget-container";
  container.style.position = "fixed";
  container.style.bottom = "20px";
  container.style.right = "20px";
  container.style.zIndex = "9999";
  container.style.width = "400px";
  container.style.height = "600px";
  container.style.maxHeight = "calc(100vh - 40px)";
  container.style.borderRadius = "20px";
  container.style.boxShadow = "0 10px 25px rgba(0,0,0,0.15)";
  container.style.overflow = "hidden";
  container.style.transition = "transform 0.3s ease";

  const iframe = document.createElement("iframe");
  const origin = window.location.origin.includes("localhost") 
    ? window.location.origin 
    : "https://your-production-domain.com"; // Replace with your domain

  // In development, we can use a relative path if the customer site is the same as the app
  // But usually it's a different domain. For now, let's use the current origin if it looks like the app.
  const appBaseUrl = window.location.origin;
  
  iframe.src = `${appBaseUrl}/embed/${slug}`;
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "none";
  
  container.appendChild(iframe);
  document.body.appendChild(container);

  // Toggle logic if needed (optional for MVP)
})();
