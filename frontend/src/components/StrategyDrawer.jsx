import React, { useEffect, useState } from "react";
import {
	Box,
	Button,
	Drawer,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	Typography,
	CircularProgress,
	IconButton,
	Chip,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DeleteIcon from "@mui/icons-material/Delete";
import { useSnackbar } from "notistack";

export default function StrategyDrawer({ isOpen, onClose }) {
	const [trades, setTrades] = useState([]);
	const [loading, setLoading] = useState(false);
	const { enqueueSnackbar } = useSnackbar();

	const fetchTrades = async () => {
		setLoading(true);
		try {
			const res = await fetch("http://localhost:8000/ibkr/all-trades");
			const data = await res.json();
			console.log(data);
			setTrades(data.trades || []);
		} catch (err) {
			console.error(err);
			enqueueSnackbar("Failed to fetch trades", { variant: "error" });
		}
		setLoading(false);
	};

	const handleCancel = async (contractSymbol) => {
		try {
			const res = await fetch("http://localhost:8000/ibkr/cancel-orders", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ contracts: [contractSymbol] }),
			});
			const data = await res.json();
			enqueueSnackbar(`Canceled: ${data.canceled.join(", ")}`, { variant: "success" });
			fetchTrades(); // Refresh
		} catch (err) {
			console.error(err);
			enqueueSnackbar("Cancel failed", { variant: "error" });
		}
	};

	useEffect(() => {
		if (isOpen) {
			fetchTrades();
		}
	}, [isOpen]);

	const isCancelable = (status) =>
		["PreSubmitted", "Submitted", "PendingSubmit", "PendingCancel"].includes(status);

	return (
		<Drawer
			open={isOpen}
			anchor="bottom"
			onClose={onClose}
			PaperProps={{ sx: { height: 700, maxHeight: "100%" } }}
		>
			<Box display="flex" justifyContent="space-between" alignItems="center" p={2}>
				<Typography variant="h6">Trade History</Typography>
				<IconButton onClick={onClose}><CloseIcon /></IconButton>
			</Box>

			{loading ? (
				<Box textAlign="center" mt={5}><CircularProgress /></Box>
			) : trades.length > 0 ? (
				<Table>
					<TableHead>
						<TableRow>
							<TableCell>Symbol</TableCell>
							<TableCell>Contract</TableCell>
							<TableCell>Qty</TableCell>
							<TableCell>Strike</TableCell>
							<TableCell>Expiry</TableCell>
							<TableCell>Side</TableCell>
							<TableCell>Price</TableCell>
							<TableCell>Status</TableCell>
							<TableCell>Action</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{trades.map((trade, i) => (
							<TableRow key={i}>
								<TableCell>{trade.symbol}</TableCell>
								<TableCell>{trade.contract}</TableCell>
								<TableCell>{trade.quantity}</TableCell>
								<TableCell>{trade.strike}</TableCell>
								<TableCell>{trade.expiry}</TableCell>
								<TableCell>{trade.side}</TableCell>
								<TableCell>${trade.limit_price?.toFixed(2)}</TableCell>
								<TableCell>
									<Chip
										label={trade.status}
										color={
											trade.status === "Filled"
												? "success"
												: trade.status === "Cancelled"
												? "default"
												: "warning"
										}
										size="small"
									/>
								</TableCell>
								<TableCell>
									{isCancelable(trade.status) ? (
										<IconButton onClick={() => handleCancel(trade.contract)}>
											<DeleteIcon />
										</IconButton>
									) : (
										"-"
									)}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			) : (
				<Box textAlign="center" p={3}>No trades found</Box>
			)}
		</Drawer>
	);
}
