
import React, { useEffect, useState } from "react";
import {
    Users,
    Search,
    Mail,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    UserCheck,
    UserX,
    Power,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import "./AdminCustomers.css";

function AdminCustomers() {
    const [customers, setCustomers] = useState([]);
    const [keyword, setKeyword] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCustomers, setTotalCustomers] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingCustomerId, setUpdatingCustomerId] = useState(null);

    const navigate = useNavigate();

    const fetchCustomers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/users/admin/customers", {
                params: {
                    keyword: search,
                    page,
                    limit: 10,
                },
            });

            setCustomers(response.data.customers || []);
            setTotalPages(response.data.totalPages || 1);
            setTotalCustomers(response.data.totalCustomers || 0);
        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to load customers."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, [search, page]);

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        setSearch(keyword.trim());
    };

    const handleCustomerStatus = async (customer) => {
        const currentStatus = customer.isActive !== false;
        const newStatus = !currentStatus;

        const confirmed = window.confirm(
            newStatus
                ? `Are you sure you want to activate ${customer.name}'s account?`
                : `Are you sure you want to deactivate ${customer.name}'s account?`
        );

        if (!confirmed) return;

        try {
            setUpdatingCustomerId(customer._id);

            const response = await API.put(
                `/users/admin/customers/${customer._id}/status`,
                {
                    isActive: newStatus,
                }
            );

            setCustomers((previousCustomers) =>
                previousCustomers.map((item) =>
                    item._id === customer._id
                        ? {
                            ...item,
                            isActive: response.data.customer.isActive,
                        }
                        : item
                )
            );

            alert(response.data.message);
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Failed to update customer account status."
            );
        } finally {
            setUpdatingCustomerId(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    return (
        <div className="admin-customers-page">
            <div className="customers-header">
                <div>
                    <h1>Customer Management</h1>
                    <p>View and manage your registered customers.</p>
                </div>

                <button
                    className="customers-refresh-btn"
                    onClick={fetchCustomers}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="customers-summary">
                <div className="customers-summary-icon">
                    <Users size={25} />
                </div>

                <div>
                    <h2>{totalCustomers}</h2>
                    <p>Total Customers</p>
                </div>
            </div>

            <form className="customers-search" onSubmit={handleSearch}>
                <Search size={19} />

                <input
                    type="text"
                    placeholder="Search by customer name or email..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                />

                <button type="submit">Search</button>
            </form>

            {error && (
                <div className="customers-error">
                    {error}
                </div>
            )}

            <div className="customers-table-container">
                <div className="customers-table-header">
                    <h2>Registered Customers</h2>
                    <span>{totalCustomers} customers</span>
                </div>

                {loading ? (
                    <div className="customers-message">
                        Loading customers...
                    </div>
                ) : customers.length === 0 ? (
                    <div className="customers-message">
                        <Users size={38} />
                        <h3>No customers found</h3>
                        <p>Try another search term.</p>
                    </div>
                ) : (
                    <div className="customers-table-scroll">
                        <table className="customers-table">
                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Email Address</th>
                                    <th>Registration Date</th>
                                    <th>Account Type</th>
                                    <th>Account Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {customers.map((customer) => {
                                    const isActive = customer.isActive !== false;
                                    const isUpdating =
                                        updatingCustomerId === customer._id;

                                    return (
                                        <tr
                                            key={customer._id}
                                            onClick={() =>
                                                navigate(
                                                    `/admin/customers/${customer._id}`
                                                )
                                            }
                                            className="clickable-customer-row"
                                        >
                                            <td>
                                                <div className="customer-name-cell">
                                                    <div className="customer-avatar">
                                                        {customer.name?.charAt(0).toUpperCase()}
                                                    </div>

                                                    <strong>{customer.name}</strong>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="customer-email-cell">
                                                    <Mail size={15} />
                                                    {customer.email}
                                                </div>
                                            </td>

                                            <td>
                                                <div className="customer-date-cell">
                                                    <CalendarDays size={15} />
                                                    {formatDate(customer.createdAt)}
                                                </div>
                                            </td>

                                            <td>
                                                <span className="customer-role-badge">
                                                    Customer
                                                </span>
                                            </td>

                                            <td>
                                                <span
                                                    className={`customer-account-status ${
                                                        isActive
                                                            ? "active"
                                                            : "inactive"
                                                    }`}
                                                >
                                                    {isActive ? (
                                                        <UserCheck size={15} />
                                                    ) : (
                                                        <UserX size={15} />
                                                    )}

                                                    {isActive ? "Active" : "Inactive"}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    className={`customer-status-btn ${
                                                        isActive
                                                            ? "deactivate"
                                                            : "activate"
                                                    }`}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleCustomerStatus(customer);
                                                    }}
                                                    disabled={isUpdating}
                                                >
                                                    <Power size={15} />

                                                    {isUpdating
                                                        ? "Updating..."
                                                        : isActive
                                                            ? "Deactivate"
                                                            : "Activate"}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {!loading && totalPages > 1 && (
                <div className="customers-pagination">
                    <button
                        onClick={() => setPage((previous) => previous - 1)}
                        disabled={page === 1}
                    >
                        <ChevronLeft size={18} />
                        Previous
                    </button>

                    <span>
                        Page {page} of {totalPages}
                    </span>

                    <button
                        onClick={() => setPage((previous) => previous + 1)}
                        disabled={page >= totalPages}
                    >
                        Next
                        <ChevronRight size={18} />
                    </button>
                </div>
            )}
        </div>
    );
}

export default AdminCustomers;
