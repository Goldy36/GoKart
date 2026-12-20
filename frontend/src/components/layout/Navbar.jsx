import { Link, NavLink, useNavigate } from "react-router-dom";
import { Moon, Sun, ShoppingCart } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCartStore } from "../../store/cartStore";

const Navbar = ({ dark, setDark }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = useCartStore((state) => state?.cart?.items ?? []);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      window.alert("Sign out failed. Please retry.");
    }
  };

  if (user?.role === "admin") return (
    <header className="border-b border-white/10 bg-black/60 text-white">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4">
        <Link to="/admin/dashboard" className="text-2xl font-bold tracking-tight">Go<span className="text-gokart-orange">Kart</span></Link>
        <span className="border-l border-white/20 pl-4 text-sm text-slate-300">Admin</span>
        <span className="ml-auto hidden text-sm text-slate-300 sm:block">{user.name}</span>
        <button onClick={handleLogout} className="ml-auto rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10 sm:ml-0">Logout</button>
      </div>
    </header>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/home" className="text-2xl font-bold tracking-tight text-white">
          Go<span className="text-gokart-orange">Kart</span>
        </Link>
        <nav className="hidden gap-5 md:flex">
          <NavLink to="/home" className="text-slate-200 hover:text-gokart-orange">
            Home
          </NavLink>
          <NavLink to="/restaurants" className="text-slate-200 hover:text-gokart-orange">
            Restaurants
          </NavLink>
          <NavLink to="/offers" className="text-slate-200 hover:text-gokart-orange">
            Offers
          </NavLink>
          <NavLink to="/ai" className="text-slate-200 hover:text-gokart-orange">
            AI Suggest
          </NavLink>
          <NavLink to="/mystery-box" className="text-slate-200 hover:text-gokart-orange">
            Mystery Box
          </NavLink>
          {user?.role === "user" && (
            <NavLink to="/favourites" className="text-slate-200 hover:text-gokart-orange">
              Favourites
            </NavLink>
          )}
        </nav>
        <div className="flex items-center gap-2">
          <button onClick={() => setDark(!dark)} className="rounded-full bg-white/10 p-2 text-white">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link to="/cart" className="relative rounded-full bg-white/10 p-2 text-white">
            <ShoppingCart size={18} />
            <span className="absolute -right-1 -top-1 rounded-full bg-gokart-orange px-1 text-[10px]">
              {items.length}
            </span>
          </Link>
          {user ? (
            <>
              {user.role === "user" && (
                <>
                  <Link to="/profile" className="rounded-lg border border-white/20 px-3 py-1 text-white">
                    Profile
                  </Link>
                  <Link to="/favourites" className="rounded-lg border border-white/20 px-3 py-1 text-white">
                    Favourites
                  </Link>
                  <Link to="/orders" className="rounded-lg border border-white/20 px-3 py-1 text-white">
                    Orders
                  </Link>
                </>
              )}
              {(user.role === "restaurant" || user.role === "restaurantOwner") && (
                <Link to="/restaurant/dashboard" className="rounded-lg border border-white/20 px-3 py-1 text-white">
                  Dashboard
                </Link>
              )}
              {user.role === "delivery" && (
                <Link
                  to="/delivery/dashboard"
                  className="rounded-lg border border-white/20 px-3 py-1 text-white"
                >
                  Dashboard
                </Link>
              )}
              {user.role === "admin" && (
                <Link
                  to="/admin/dashboard"
                  className="rounded-lg border border-white/20 px-3 py-1 text-white"
                >
                  Dashboard
                </Link>
              )}
              <button onClick={handleLogout} className="rounded-lg bg-gokart-orange px-3 py-1 text-white">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="rounded-lg bg-gokart-orange px-3 py-1 text-white">
                Login
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
