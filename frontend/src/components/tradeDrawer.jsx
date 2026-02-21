import { useState, useEffect } from "react";
import { useSnackbar } from "notistack";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import {
	Accordion,
	AccordionDetails,
	AccordionSummary,
	Input,
	Paper,
	TableCell,
	TextField,
	Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { FormControl } from "@mui/material";
import { Table } from "@mui/material";
import { TableHead } from "@mui/material";
import { IconButton } from "@mui/material";
import { TableRow } from "@mui/material";
import { TableBody } from "@mui/material";
import { InputLabel } from "@mui/material";
import { Chip } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import DataObjectIcon from "@mui/icons-material/DataObject";

import IbLogo from "../assets/IB_logo.webp";

export default function TradeDrawer({ tradeData, isOpen, onClose }) {
	const { enqueueSnackbar } = useSnackbar();

	const handleToast = (message, variant = "info") => {
		// variant could be success, error, warning, info, or default
		enqueueSnackbar(message, { variant: variant });
	};

	const [open, setOpen] = useState(isOpen);

	// Update internal state when prop changes
	useEffect(() => {
		setOpen(isOpen);
	}, [isOpen]);

	const handleClose = () => {
		setOpen(false);
		if (onClose) {
			onClose();
		}
	};

	const tableHeaders = [
		"Side",
		"Type",
		"Quantity",
		"Exp. Date",
		"Strike",
		"Limit Price",
		"Contract ID",
	];

	const [strategySize, setStrategySize] = useState(1);

	const [submitting, setSubmitting] = useState(false);

	const handleSubmit = async () => {
		setSubmitting(true);
		handleToast("Submitting position...", "info");
	
		try {
			const response = await fetch("http://localhost:8000/ibkr/submit-position", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					legs: tradeData.legs,
					strategy_size: strategySize,
				}),
			});
	
			const result = await response.json();
	
			if (!response.ok) {
				throw new Error(result.detail || "Submission failed");
			}
	
			// Check if any legs failed
			const failedLegs = result.orders.filter((order) => order.error);
			const successfulLegs = result.orders.length - failedLegs.length;
	
			if (failedLegs.length === 0) {
				handleToast("Position submitted successfully!", "success");
			} else if (successfulLegs > 0) {
				handleToast(
					`${successfulLegs} leg(s) submitted, ${failedLegs.length} failed.`,
					"warning"
				);
			} else {
				handleToast("All legs failed to submit.", "error");
			}
	
			console.log("Submission result:", result);
		} catch (error) {
			console.error("Error:", error);
			handleToast(`Error: ${error.message}`, "error");
		} finally {
			setSubmitting(false);
		}
	};
	

	const DrawerContent = Object.keys(tradeData).length > 0 && (
		<Box sx={{ width: "100%", padding: 2 }} role="presentation">
			<Box
				sx={{
					display: "flex",
					justifyContent: "space-between",
					alignItems: "center",
					mb: 2,
				}}>
				<Box gap={1}>
					<Typography variant="h6">
						{tradeData.strategy
							? tradeData.strategy
									.replace("_", " ")
									.split(" ")
									.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
									.join(" ")
							: ""}
						- {tradeData.name}
					</Typography>
					<Typography variant="caption"></Typography>
				</Box>
				<IconButton onClick={handleClose}>
					<CloseIcon />
				</IconButton>
			</Box>
			<Divider sx={{ mb: 2 }}>
				<Chip
					label={tradeData.score_10_scale}
					variant="filled"
					color={
						tradeData.score >= 0.8
							? "success"
							: tradeData.score >= 0.7
							? "warning"
							: "error"
					}
					size="small"
				/>
			</Divider>

			<Table>
				<TableHead>
					<TableRow>
						{tableHeaders.map((head) => (
							<TableCell key={head}>{head}</TableCell>
						))}
					</TableRow>
				</TableHead>
				<TableBody>
					{tradeData.legs &&
						tradeData.legs.map((leg, index) => (
							<TableRow key={leg.contract}>
								<TableCell>
									{leg.quantity < 0 ? (
										<Typography color="error">SELL</Typography>
									) : (
										<Typography color="success">BUY</Typography>
									)}
								</TableCell>

								<TableCell>
									{leg.contract &&
										(() => {
											// Find the last occurrence of C or P before the strike number
											const match = leg.contract.match(/[CP](?=\d+\.?\d*$)/);
											return match
												? match[0] === "C"
													? "CALL"
													: "PUT"
												: "UNKNOWN";
										})()}
								</TableCell>

								<TableCell>{Math.abs(leg.quantity)}</TableCell>

								<TableCell>
									{leg.contract &&
										(() => {
											// Extract date from format [TICKER][YYMMDD][P|C][STRIKE]
											const dateMatch = leg.contract.match(/(\d{6})[CP]/);
											if (dateMatch) {
												const dateStr = dateMatch[1];
												// Parse YYMMDD format
												const year = "20" + dateStr.substring(0, 2);
												const month = dateStr.substring(2, 4);
												const day = dateStr.substring(4, 6);
												return `${year}-${month}-${day} (${tradeData.days_to_expiration[
													index
												].toFixed()})`;
											}
											return "N/A";
										})()}
								</TableCell>

								<TableCell>{tradeData.strike[index]}</TableCell>

								<TableCell>
									{leg.contract &&
										(() => {
											const isSell = leg.quantity < 0;
											const spread = leg.ask - leg.bid;
											const limitPrice = isSell
												? +(leg.ask - 0.33 * spread).toFixed(2)
												: +(leg.bid + 0.33 * spread).toFixed(2);
											return limitPrice;
										})()}
								</TableCell>

								<TableCell>
									<Button
										startIcon={<ContentCopyIcon />}
										onClick={() => {
											navigator.clipboard
												.writeText(leg.contract)
												.then(() => {
													handleToast(
														"Contract Copied to Clipboard",
														"success"
													);
												})
												.catch((err) => {
													handleToast("failed to copy Contract", "error");
												});
										}}>
										{leg.contract}
									</Button>
								</TableCell>
							</TableRow>
						))}
				</TableBody>
			</Table>

			<Paper elevation={2} sx={{ p: 1, gap: 2, display: "flex", flexDirection: "column" }}>
				<Box gap={2} display={"flex"} alignItems={"center"}>
					Spread Price tag:{" "}
					<Chip
						variant="outlined"
						label={
							"$" + new Intl.NumberFormat("en-US").format(tradeData.max_profit * 100)
						}
					/>
				</Box>

				<TextField
					type="number"
					id="strategySize"
					value={strategySize}
					variant="outlined"
					onChange={(e) => {
						e.target.value < 1 ? setStrategySize(1) : setStrategySize(e.target.value);
					}}
					slotProps={{ input: { min: 1 } }}
				/>

				<Box gap={2} display={"flex"} alignItems={"center"}>
					Debit/Credit:
					<Typography variant="h6">
						{"$" +
							new Intl.NumberFormat("en-US").format(
								tradeData.max_profit * 100 * strategySize
							)}
					</Typography>
				</Box>
				<Box display={"flex"} justifyContent={"space-between"} alignItems={"center"}>
					<Box display={"flex"} alignItems={"center"} gap={1}>
						<Typography variant="caption" color="textSecondary">
							powered by:
						</Typography>
						<img srcSet={IbLogo} src={IbLogo} loading="lazy" height={25} />
					</Box>
					<Button
						variant="contained"
						color="primary"
						onClick={handleSubmit}
						disabled={submitting}>
						{submitting ? "Submitting..." : "Submit Position"}
					</Button>
				</Box>
			</Paper>
		</Box>
	);

	return (
		<div>
			<Drawer
				open={open}
				onClose={handleClose}
				anchor="right"
				slotProps={{
					paper: {
						sx: {
							width: 800,
							maxWidth: "100%",
							justifyContent: "space-between",
						},
					},
				}}>
				{tradeData && Object.keys(tradeData).length > 0 ? DrawerContent : null}

				<Accordion>
					<AccordionSummary
						expandIcon={<ExpandMoreIcon />}
						aria-controls="panel1-content"
						id="panel1-header">
						<Typography
							component="span"
							sx={{ gap: 1, display: "flex", alignItems: "center" }}>
							<DataObjectIcon />
							Raw Data
						</Typography>
					</AccordionSummary>
					<AccordionDetails>
						<div>
							<Paper elevation={3}>
								<Paper
									elevation={0}
									sx={{
										px: 2,
										py: 1,
										borderEndEndRadius: 0,
										borderEndStartRadius: 0,
										display: "flex",
										justifyContent: "space-between",
										alignItems: "center",
									}}>
									<Typography fontFamily={"monospace"} fontSize={"small"}>
										json
									</Typography>
									<IconButton
										size="10"
										onClick={() => {
											navigator.clipboard.writeText(
												JSON.stringify(tradeData, null, 4)
											);
											handleToast(`${tradeData.name} Data Copied`, "success");
										}}>
										<ContentCopyIcon fontSize="small" />
									</IconButton>
								</Paper>
								<pre style={{ paddingInline: "1rem" }}>
									{Object.keys(tradeData).length > 0 &&
										JSON.stringify(tradeData, null, 4)}
								</pre>
							</Paper>
						</div>
					</AccordionDetails>
				</Accordion>
			</Drawer>
		</div>
	);
}
