import { useState } from "react";
import { DataGrid } from "@mui/x-data-grid";
import { Button } from "@mui/material";
import TradeDrawer from "./tradeDrawer";
import { Typography } from "@mui/material";
import { Box } from "@mui/material";

export default function OptionGrid({ data, loadingStat }) {
	const rows = data.map((item, index) => ({ id: `${item.legs[0].contract}_${index}`, ...item }));
	const [tradeData, setTradeData] = useState({});
	const [drawerOpen, setDrawerOpen] = useState(false);

	const columns = [
		{ field: "underlying", headerName: "Symbol" },
		{
			field: "strategy",
			headerName: "strategy",
			renderCell: (params) => params.row.strategy && params.row.strategy.replace("_", " "),
		},
		{
			field: "score",
			headerName: "Score",
			renderCell: (params) => {
				const score = params.row.score_10_scale;
				const style = { display: "flex", alignItems: "center", height: "100%" };
				const variant = score >= 8 ? "success" : score >= 7 ? "warning" : "error";

				return (
					<Typography sx={style} color={variant}>
						{score}
					</Typography>
				);
			},
		},
		{
			field: "max_return_margin",
			headerName: "Expected Return (%)",
			renderCell: (params) => (params.row.max_return_margin * 100).toFixed(2),
		},
		{
			field: "max_loss",
			headerName: "Max Loss ($)",
			flex: 1,
			type: "number",
		},
		{
			field: "entry_cost",
			headerName: "Entry Cost",
			flex: 1,
			renderCell: (params) => (params.row.max_loss).toFixed(3),
		},
		{
			field: "total_vol",
			headerName: "Liquidity",
			flex: 1,
			type: "number",
		},
		{
			field: "dte",
			headerName: "DTE",
			flex: 1,
			type: "number",
		},
	
		{
			field: "action",
			headerName: "Action",
			renderCell: (params) => (
				<div
					style={{
						display: "flex",
						justifyContent: "flex-start",
						alignItems: "center",
						width: "100%",
						height: "100%",
					}}>
					<Button
						onClick={() => {
							setTradeData(params.row);
							setDrawerOpen(true);
						}}>
						trade
					</Button>
				</div>
			),
		},
	];

	return (
		<>
			<div style={{ height: 600, width: "100%" }}>
				<DataGrid
					rows={rows.map((row, index) => ({ ...row, rowNumber: index + 1 }))}
					columns={[{ field: "rowNumber", headerName: "#", width: 50 }, ...columns]}
					pageSize={10}
					rowsPerPageOptions={[10, 25, 50]}
					disableSelectionOnClick
					showToolbar
					loading={loadingStat}
				/>
			</div>
			<TradeDrawer
				tradeData={tradeData}
				isOpen={drawerOpen}
				onClose={() => setDrawerOpen(false)}
			/>
		</>
	);
}
