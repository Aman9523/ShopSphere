import React, { useEffect, useState } from "react";
import API from "../services/api";
import "./AdminReturns.css";
import {
    RotateCcw,
    RefreshCw,
    Package,
    User,
    CalendarDays,
} from "lucide-react";

const AdminReturns = () => {
    const [returnRequests, setReturnRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [processingOrderId, setProcessingOrderId] = useState(null);

    const fetchReturnRequests = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/orders/admin/returns");

            setReturnRequests(response.data.returnRequests || []);
        } catch (error) {
            console.error("Failed to fetch return requests:", error);
            setError("Failed to load return requests.");
        } finally {
            setLoading(false);
        }
    };

    const handleReturnDecision = async (order, status) => {
        const action = status === "Approved" ? "approve" : "reject";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} this return request?`
        );

        if (!confirmed) return;

        const adminNote = window.prompt(
            "Enter an optional note for the customer:"
        );

        if (adminNote === null) return;

        if (adminNote.trim().length > 500) {
            alert("Admin note cannot exceed 500 characters.");
            return;
        }

        try {
            setProcessingOrderId(order._id);

            await API.put(`/orders/admin/returns/${order._id}`, {
                status,
                adminNote: adminNote.trim(),
            });

            await fetchReturnRequests();

            alert(`Return request ${action}d successfully.`);
        } catch (error) {
            console.error("Return decision error:", error);

            alert(
                error.response?.data?.message ||
                "Failed to update return request."
            );
        } finally {
            setProcessingOrderId(null);
        }
    };


    const handleProcessRefund = async (order) => {
        const confirmed = window.confirm(
            `Record a demo refund of ₹${Number(order.totalPrice).toLocaleString("en-IN")} for this order?`
        );

        if (!confirmed) return;

        try {
            setProcessingOrderId(order._id);

            const response = await API.put(
                `/orders/admin/returns/${order._id}/refund`
            );

            await fetchReturnRequests();

            alert(
                `Demo refund of ₹${Number(response.data.refundAmount).toLocaleString("en-IN")} recorded successfully.`
            );
        } catch (error) {
            console.error("Refund processing error:", error);

            alert(
                error.response?.data?.message ||
                "Failed to process refund."
            );
        } finally {
            setProcessingOrderId(null);
        }
    };
    useEffect(() => {
        fetchReturnRequests();
    }, []);

    return (
        <div className="admin-returns-page">
            <div className="admin-returns-header">
                <div>
                    <h1>Return & Refund Management</h1>
                    <p>Manage customer return requests and refunds.</p>
                </div>

                <button
                    onClick={fetchReturnRequests}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {loading ? (
                <p>Loading return requests...</p>
            ) : error ? (
                <p>{error}</p>
            ) : returnRequests.length === 0 ? (
                <div className="admin-returns-empty">
                    <RotateCcw size={40} />
                    <h3>No Return Requests</h3>
                    <p>Customer return requests will appear here.</p>
                </div>
            ) : (
                <div className="admin-returns-list">
                    {returnRequests.map((order) => (
                        <div
                            className="admin-return-card"
                            key={order._id}
                        >
                            <div className="admin-return-card-header">
                                <h3>
                                    Order #{order._id.slice(-8).toUpperCase()}
                                </h3>

                                <span className={`return-status-badge ${order.returnDetails.status.toLowerCase().replace(" ", "-")}`}>
                                    {order.returnDetails.status}
                                </span>
                            </div>

                            <div className="admin-return-info">
                                <p>
                                    <User size={16} />
                                    {order.user?.name || "Unknown Customer"}
                                </p>

                                <p>
                                    <Package size={16} />
                                    {order.orderItems?.length || 0} Products
                                </p>

                                <p>
                                    <CalendarDays size={16} />
                                    {order.returnDetails.requestedAt
                                        ? new Date(
                                            order.returnDetails.requestedAt
                                        ).toLocaleDateString("en-IN")
                                        : "N/A"}
                                </p>
                            </div>

                            <div className="admin-return-reason">
                                <strong>Return Reason:</strong>
                                <p>{order.returnDetails.reason}</p>
                            </div>

                            <div className="admin-return-amount">
                                <strong>Order Total:</strong>
                                <span>
                                    ₹{Number(order.totalPrice || 0).toLocaleString("en-IN")}
                                </span>
                            </div>
                            {order.returnDetails.status === "Requested" && (
                                <div className="admin-return-actions">
                                    <button
                                        className="approve-return-btn"
                                        onClick={() =>
                                            handleReturnDecision(order, "Approved")
                                        }
                                        disabled={processingOrderId === order._id}
                                    >
                                        {processingOrderId === order._id
                                            ? "Processing..."
                                            : "Approve Return"}
                                    </button>

                                    <button
                                        className="reject-return-btn"
                                        onClick={() =>
                                            handleReturnDecision(order, "Rejected")
                                        }
                                        disabled={processingOrderId === order._id}
                                    >
                                        Reject Return
                                    </button>
                                </div>
                            )}
                            {order.returnDetails.status === "Approved" && (
                                <div className="admin-return-actions">
                                    <button
                                        className="process-refund-btn"
                                        onClick={() => handleProcessRefund(order)}
                                        disabled={processingOrderId === order._id}
                                    >
                                        {processingOrderId === order._id
                                            ? "Processing..."
                                            : "Process Demo Refund"}
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AdminReturns;