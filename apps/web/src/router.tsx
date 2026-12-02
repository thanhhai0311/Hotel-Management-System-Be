import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RequireAuth } from '@/components/common';
import PublicLayout from '@/layouts/PublicLayout';
import AdminLayout from '@/layouts/AdminLayout';
import Home from '@/pages/public/Home';
import Search from '@/pages/public/Search';
import RoomTypeDetail from '@/pages/public/RoomTypeDetail';
import Checkout from '@/pages/public/Checkout';
import Promotions from '@/pages/public/Promotions';
import Reviews from '@/pages/public/Reviews';
import Login from '@/pages/auth/Login';
import Register from '@/pages/auth/Register';
import MyBookings from '@/pages/account/MyBookings';
import MyBills from '@/pages/account/MyBills';
import Profile from '@/pages/account/Profile';
import Dashboard from '@/pages/admin/Dashboard';
import RoomMap from '@/pages/admin/RoomMap';
import Bookings from '@/pages/admin/Bookings';
import NewBooking from '@/pages/admin/NewBooking';
import Bills from '@/pages/admin/Bills';
import BookingServices from '@/pages/admin/BookingServices';
import Rooms from '@/pages/admin/Rooms';
import RoomTypes from '@/pages/admin/RoomTypes';
import Services from '@/pages/admin/Services';
import PromotionsAdmin from '@/pages/admin/Promotions';
import Customers from '@/pages/admin/Customers';
import Accounts from '@/pages/admin/Accounts';
import Shiftings from '@/pages/admin/Shiftings';
import ReviewsAdmin from '@/pages/admin/Reviews';
import { Locations, Roles, RoomPromotions, RoomStatuses, ServiceCategories, Shifts } from '@/pages/admin/Catalogs';

const ADMIN = ['ADMIN'];
const STAFF = ['ADMIN', 'STAFF'];
const guard = (roles: string[], el: JSX.Element) => <RequireAuth roles={roles}>{el}</RequireAuth>;

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/search', element: <Search /> },
      { path: '/room-types/:id', element: <RoomTypeDetail /> },
      { path: '/promotions', element: <Promotions /> },
      { path: '/reviews', element: <Reviews /> },
      { path: '/checkout', element: <Checkout /> },
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      { path: '/account', element: <Navigate to="/account/bookings" replace /> },
      { path: '/account/bookings', element: guard(['CUSTOMER', ...STAFF], <MyBookings />) },
      { path: '/account/bills', element: guard(['CUSTOMER', ...STAFF], <MyBills />) },
      { path: '/account/profile', element: guard(['CUSTOMER', ...STAFF, 'HOUSEKEEPER'], <Profile />) },
    ],
  },
  {
    path: '/admin',
    element: guard(STAFF, <AdminLayout />),
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'room-map', element: <RoomMap /> },
      { path: 'bookings', element: <Bookings /> },
      { path: 'bookings/new', element: <NewBooking /> },
      { path: 'bills', element: <Bills /> },
      { path: 'booking-services', element: <BookingServices /> },
      { path: 'customers', element: <Customers /> },
      { path: 'shiftings', element: <Shiftings /> },
      { path: 'shifts', element: <Shifts /> },
      { path: 'reviews', element: guard(ADMIN, <ReviewsAdmin />) },
      { path: 'rooms', element: guard(ADMIN, <Rooms />) },
      { path: 'room-types', element: guard(ADMIN, <RoomTypes />) },
      { path: 'room-statuses', element: guard(ADMIN, <RoomStatuses />) },
      { path: 'services', element: guard(ADMIN, <Services />) },
      { path: 'service-categories', element: guard(ADMIN, <ServiceCategories />) },
      { path: 'promotions', element: guard(ADMIN, <PromotionsAdmin />) },
      { path: 'room-promotions', element: guard(ADMIN, <RoomPromotions />) },
      { path: 'accounts', element: guard(ADMIN, <Accounts />) },
      { path: 'roles', element: guard(ADMIN, <Roles />) },
      { path: 'locations', element: guard(ADMIN, <Locations />) },
      { path: 'profile', element: <Profile /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
