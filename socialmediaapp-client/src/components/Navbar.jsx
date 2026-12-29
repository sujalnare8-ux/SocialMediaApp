import { Link, NavLink, useNavigate } from "react-router-dom";
import { getMyId } from "../api/user";

const linkClass = ({ isActive }) => "nav-link" + (isActive ? " active" : "");

export default function Navbar() {
  const navigate = useNavigate();
  const myId = getMyId();
  const name = localStorage.getItem("displayName");

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">Social Media App</Link>
        <NavLink to="/" end className={linkClass}>Feed</NavLink>
        <NavLink to="/chat" className={linkClass}>Chat</NavLink>
        <NavLink to={`/profile/${myId}`} className={linkClass}>{name}</NavLink>
        <button onClick={logout}>Logout</button>
      </div>
    </nav>
  );
}