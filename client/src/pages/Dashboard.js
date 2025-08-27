import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  useTheme,
  alpha,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
// Chart imports removed as charts are no longer used
import axios from 'axios';

// ChartJS registration removed as charts are no longer used

function Dashboard() {
  const [salesData, setSalesData] = useState([]);
  const [purchaseData, setPurchaseData] = useState([]);
  const [summary, setSummary] = useState({
    totalSales: 0,
    totalPurchases: 0,
    netProfit: 0,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/bills');
        const bills = response.data;

        // Process data for charts
        const salesByDate = {};
        const purchasesByDate = {};

        bills.forEach(bill => {
          const date = new Date(bill.date).toLocaleDateString();
          if (bill.billType === 'sale') {
            salesByDate[date] = (salesByDate[date] || 0) + bill.totalAmount;
          } else {
            purchasesByDate[date] = (purchasesByDate[date] || 0) + bill.totalAmount;
          }
        });

        setSalesData(Object.entries(salesByDate));
        setPurchaseData(Object.entries(purchasesByDate));

        // Calculate summary
        const totalSales = bills
          .filter(bill => bill.billType === 'sale')
          .reduce((sum, bill) => sum + bill.totalAmount, 0);

        const totalPurchases = bills
          .filter(bill => bill.billType === 'purchase')
          .reduce((sum, bill) => sum + bill.totalAmount, 0);

        setSummary({
          totalSales,
          totalPurchases,
          netProfit: totalSales - totalPurchases,
        });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      }
    };

    fetchData();
  }, []);

  const theme = useTheme();

  // Chart data variables removed as charts are no longer used

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography 
        variant="h4" 
        sx={{ 
          mb: 4, 
          fontWeight: 700,
          background: theme.palette.background.gradient,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          display: 'inline-block'
        }}
      >
        Dashboard Overview
      </Typography>
      
      <Grid container spacing={3}>
        {/* Summary Cards */}
        <Grid item xs={12} md={4}>
          <Card 
            elevation={2} 
            sx={{ 
              borderRadius: 3,
              overflow: 'hidden',
              transition: 'transform 0.3s, box-shadow 0.3s',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: theme.shadows[10],
              }
            }}
          >
            <Box sx={{ 
              height: 8, 
              width: '100%', 
              backgroundColor: theme.palette.primary.main 
            }} />
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Total Sales
                </Typography>
                <Box sx={{ 
                  backgroundColor: alpha(theme.palette.primary.main, 0.1),
                  borderRadius: '50%',
                  width: 48,
                  height: 48,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <TrendingUpIcon sx={{ color: theme.palette.primary.main, fontSize: 28 }} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                ₹{Number(summary.totalSales || 0).toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card 
            elevation={2} 
            sx={{ 
              borderRadius: 3,
              overflow: 'hidden',
              transition: 'transform 0.3s, box-shadow 0.3s',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: theme.shadows[10],
              }
            }}
          >
            <Box sx={{ 
              height: 8, 
              width: '100%', 
              backgroundColor: theme.palette.secondary.main 
            }} />
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Total Purchases
                </Typography>
                <Box sx={{ 
                  backgroundColor: alpha(theme.palette.secondary.main, 0.1),
                  borderRadius: '50%',
                  width: 48,
                  height: 48,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <TrendingDownIcon sx={{ color: theme.palette.secondary.main, fontSize: 28 }} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                ₹{Number(summary.totalPurchases || 0).toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card 
            elevation={2} 
            sx={{ 
              borderRadius: 3,
              overflow: 'hidden',
              transition: 'transform 0.3s, box-shadow 0.3s',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: theme.shadows[10],
              }
            }}
          >
            <Box sx={{ 
              height: 8, 
              width: '100%', 
              backgroundColor: theme.palette.success.main 
            }} />
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Net Profit
                </Typography>
                <Box sx={{ 
                  backgroundColor: alpha(theme.palette.success.main, 0.1),
                  borderRadius: '50%',
                  width: 48,
                  height: 48,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <AccountBalanceWalletIcon sx={{ color: theme.palette.success.main, fontSize: 28 }} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                ₹{Number(summary.netProfit || 0).toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Charts section removed as requested */}
      </Grid>
    </Container>
  );
}

export default Dashboard;