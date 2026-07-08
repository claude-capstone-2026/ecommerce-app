import { NavLink, useNavigate } from "react-router-dom";
import { useCartStore } from "../store/cartStore";
import { useSession, signOut } from "../lib/auth-client";

export function Header() {
  const totalItems = useCartStore((state) => state.totalItems());
  const { data: session, isPending } = useSession();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            S
          </span>
          ShopSphere
        </NavLink>

        <nav className="flex items-center gap-2 sm:gap-4">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `hidden text-sm font-medium sm:block ${
                isActive ? "text-brand-600" : "text-slate-600 hover:text-slate-900"
              }`
            }
          >
            Products
          </NavLink>
          <NavLink
            to="/cart"
            className={({ isActive }) =>
              `relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                isActive ? "bg-brand-50 text-brand-600" : "text-slate-600 hover:bg-slate-100"
              }`
            }
          >
            Cart
            {totalItems > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-xs font-semibold text-white">
                {totalItems}
              </span>
            )}
          </NavLink>

          {!isPending && session && (
            <>
              <NavLink
                to="/orders"
                className={({ isActive }) =>
                  `hidden text-sm font-medium sm:block ${
                    isActive ? "text-brand-600" : "text-slate-600 hover:text-slate-900"
                  }`
                }
              >
                My Orders
              </NavLink>
              <span className="hidden text-sm text-slate-500 md:block">
                {session.user.name || session.user.email}
              </span>
              <button
                onClick={handleSignOut}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Sign out
              </button>
            </>
          )}

          {!isPending && !session && (
            <NavLink
              to="/sign-in"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Sign in
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
