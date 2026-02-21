import { useState, useEffect } from "react";
import {
	Box,
	AppBar,
	Toolbar,
	Typography,
	CssBaseline,
	ThemeProvider,
	createTheme,
	Container,
	Button,
	CircularProgress,
	IconButton,
	Divider,
} from "@mui/material";
import axios from "axios";
import OptionGrid from "./components/optionGrid";
import SearchIcon from "@mui/icons-material/Search";
import DeleteIcon from "@mui/icons-material/Delete";
import StrategyDrawer from "./components/StrategyDrawer";

// Configure axios base URL
axios.defaults.baseURL = "http://localhost:8000";

function App() {
	const [data, setData] = useState([]);
	const [loadingData, setLoadingData] = useState(true);

	const [strategyOpen, setStrategyOpen] = useState(false);

	const fetchData = (strategy) => {
		axios;
		setLoadingData(true);
		axios
			.get(`/api/${strategy}`)
			.then((response) => {
				setData(response.data);
				setLoadingData(false);
				localStorage.setItem("ironCondorData", JSON.stringify(response.data));
			})
			.catch((error) => {
				console.error("Error fetching data:", error);
				setLoadingData(false);
			});
	};

	const darkTheme = createTheme({
		palette: {
			mode: "dark",
		},
	});

	useEffect(() => {
		// saving data on localStorage
		const localData = localStorage.getItem("ironCondorData");
		if (localData) {
			setData(JSON.parse(localData));
			setLoadingData(false);
		} else {
			fetchData("iron-condor");
		}

		axios
			.get("/ibkr/connect")
			.then((response) => console.log(response))
			.catch((error) => console.error("Error fetching data:", error));
	}, []);

	return (
		<ThemeProvider theme={darkTheme}>
			<CssBaseline />
			<Box sx={{ flexGrow: 1 }}>
				<AppBar position="static">
					<Toolbar>
						<Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
							Option AI
						</Typography>
						{/* IBKR Status Badge */}
						<Button></Button>
					</Toolbar>
				</AppBar>
				<Container maxWidth="xl" sx={{ mt: 4 }}>
					<Box sx={{ display: "flex", gap: 2, alignItems: "center", mb: 2 }}>
						{loadingData ? (
							<Button
								startIcon={<CircularProgress size={20} />}
								variant="contained"
								disabled>
								<>Loading Data</>
							</Button>
						) : (
							<Button
								startIcon={<SearchIcon />}
								variant="contained"
								onClick={() => {
									fetchData("iron-condor");
								}}>
								<>Start Scan </>
							</Button>
						)}
						<IconButton
							onClick={() => {
								setData([]);
							}}>
							<DeleteIcon />
						</IconButton>
					</Box>

					<OptionGrid data={data} loadingStat={loadingData} />

					<Box display={"flex"} justifyContent={"center"} gap={2} py={3}>
						<Button onClick={() => setStrategyOpen(true)}>View Strategies</Button>
					</Box>

					<StrategyDrawer isOpen={strategyOpen} onClose={() => setStrategyOpen(false)} />
				</Container>
			</Box>
		</ThemeProvider>
	);
}

export default App;
