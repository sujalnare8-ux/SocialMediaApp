 // Reads the logged-in user's id from the JWT saved in the browser
export function getMyId() {
  try {
    const token = localStorage.getItem("token");
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(payload));
    return json["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"];
  } catch {
    return null;
  }
}