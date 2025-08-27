import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Typography,
  Box,
  IconButton,
  TextField,
} from '@mui/material';
import {
  Add as AddIcon,
  GetApp as PdfIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axios from 'axios';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

function Bills() {
  const navigate = useNavigate();
  const [bills, setBills] = useState([]);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [filterType, setFilterType] = useState('all');

  const fetchBills = useCallback(async () => {
    try {
      let url = 'http://localhost:5000/api/bills';
      const params = new URLSearchParams();

      if (startDate) {
        params.append('startDate', startDate.toISOString());
      }
      if (endDate) {
        params.append('endDate', endDate.toISOString());
      }
      if (filterType !== 'all') {
        params.append('billType', filterType);
      }

      const response = await axios.get(`${url}?${params.toString()}`);
      setBills(response.data);
    } catch (error) {
      console.error('Error fetching bills:', error);
    }
  }, [startDate, endDate, filterType]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this bill?')) {
      try {
        await axios.delete(`http://localhost:5000/api/bills/${id}`);
        fetchBills();
      } catch (error) {
        console.error('Error deleting bill:', error);
      }
    }
  };

  const handleExportPDF = async (billData) => {
    try {
      console.log('Generating PDF for bill:', billData.billNumber);
      const doc = new jsPDF();
      
      // Business Info - Fixed Header
      doc.setLineWidth(0.5);
      doc.rect(10, 10, 190, 25);
      
      // Business name - CHANGED
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('R.K TEX FEB', 105, 20, { align: 'center' });
      
      // Address - CHANGED (removed phone numbers)
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text('69, Sachin GIDC, Surat', 105, 26, { align: 'center' });
      doc.text('GSTIN: 24XXXXXXXXX1Z1', 105, 31, { align: 'center' });

      // Bill To section
      let y = 45;
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.text('BILL TO', 15, y);
      
      // Customer details - DYNAMIC VALUES
      doc.setFont(undefined, 'normal');
      doc.setFontSize(10);
      doc.text(billData.customer.name || 'Sampada singh', 15, y + 6);
      doc.text(billData.customer.address || '18, Raj Darshan, Amrutdham, Jodhpur, Rajasthan, 342001', 15, y + 12);
      doc.text('India', 15, y + 18);
      doc.text(`Phone Number: ${billData.customer.phone || '9876543210'}`, 15, y + 24);
      doc.text(`GSTIN: ${billData.customer.gstNumber || 'XXXXXXXXX1Z1'}`, 15, y + 30);
      doc.text('Place of Supply: Gujarat', 15, y + 36);

      // Invoice details (right side) - DYNAMIC VALUES
      doc.text('Invoice No.', 140, y + 6);
      doc.text(billData.billNumber || '501', 180, y + 6);
      doc.text('Invoice Date', 140, y + 12);
      doc.text(new Date(billData.date).toLocaleDateString() || '1 August 2023', 180, y + 12);

      // Predefined Table Structure - ADJUSTED FOR CENTERING
      y = 95;
      const tableStartY = y;
      const rowHeight = 8;
      // Adjusted column widths and positions for better centering
      const colWidths = [15, 65, 20, 28, 28, 32]; // Total = 188
      const colPositions = [16, 31, 96, 116, 144, 172]; // Centered within page

      // Table Header - BLACK AND WHITE
      doc.setFillColor(0, 0, 0); // Changed to black
      doc.rect(15, y, 188, rowHeight, 'F'); // Adjusted width for centering
      doc.setTextColor(255, 255, 255); // White text
      doc.setFont(undefined, 'bold');
      doc.setFontSize(9);
      
      doc.text('Sr. No.', colPositions[0] + 7, y + 5, { align: 'center' });
      doc.text('Items', colPositions[1] + 32, y + 5, { align: 'center' });
      doc.text('Quantity', colPositions[2] + 10, y + 5, { align: 'center' });
      doc.text('Price / Unit', colPositions[3] + 14, y + 5, { align: 'center' });
      doc.text('Tax / Unit', colPositions[4] + 14, y + 5, { align: 'center' });
      doc.text('Amount', colPositions[5] + 16, y + 5, { align: 'center' });

      y += rowHeight;

      // Predefined 15 rows - DYNAMIC DATA FILLS THESE ROWS
      doc.setTextColor(0, 0, 0);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(9);

      // Draw 15 empty rows with borders
      for (let i = 0; i < 15; i++) {
        // Row border
        doc.setLineWidth(0.3);
        doc.rect(15, y, 188, rowHeight); // Adjusted width
        
        // Column separators
        for (let j = 1; j < colPositions.length; j++) {
          doc.line(colPositions[j], y, colPositions[j], y + rowHeight);
        }

        // Fill with dynamic data if available
        if (i < billData.items.length) {
          const item = billData.items[i];
          const quantity = Number(item.quantity) || 0;
          const price = Number(item.pricePerUnit) || 0;
          const tax = Number(item.taxPerUnit) || 0;
          const total = quantity * price + quantity * tax;

          // Sr. No.
          doc.text((i + 1).toString(), colPositions[0] + 7, y + 5, { align: 'center' });
          
          // Item name - truncate if too long
          const itemName = item.product.name || '';
          const truncatedName = itemName.length > 22 ? itemName.substring(0, 22) + '...' : itemName;
          doc.text(truncatedName, colPositions[1] + 2, y + 5);
          
          // Quantity
          doc.text(quantity.toString(), colPositions[2] + 10, y + 5, { align: 'center' });
          
          // Price - better formatting and centering
          doc.text(`Rs. ${price.toFixed(2)}`, colPositions[3] + 26, y + 5, { align: 'right' });
          
          // Tax - better formatting and centering
          doc.text(`Rs. ${tax.toFixed(2)}`, colPositions[4] + 26, y + 5, { align: 'right' });
          
          // Amount - better formatting and centering
          doc.text(`Rs. ${total.toFixed(2)}`, colPositions[5] + 30, y + 5, { align: 'right' });
        }

        y += rowHeight;
      }

      // Summary section with BLACK AND WHITE styling
      y += 5;
      
      // Calculate totals
      const subtotal = billData.items.reduce((sum, item) => {
        const quantity = Number(item.quantity) || 0;
        const price = Number(item.pricePerUnit) || 0;
        const tax = Number(item.taxPerUnit) || 0;
        return sum + (quantity * price + quantity * tax);
      }, 0);
      
      const discount = Number(billData.discount) || 0;
      const totalAmount = subtotal - discount;
      const receivedAmount = Number(billData.receivedAmount) || 0;
      const dueBalance = totalAmount - receivedAmount;

      // Summary rows with BLACK AND WHITE borders
      const summaryRows = [
        { label: 'Sub Total', value: subtotal.toFixed(2), isBold: false },
        { label: 'Discount', value: discount.toFixed(2), isBold: false },
        { label: 'Total', value: totalAmount.toFixed(2), isBold: true },
        { label: 'Received Amount', value: receivedAmount.toFixed(2), isBold: false },
        { label: 'Due Balance', value: dueBalance.toFixed(2), isBold: true },
      ];

      summaryRows.forEach((row, index) => {
        // Draw row background - BLACK AND WHITE
        if (row.isBold) {
          doc.setFillColor(0, 0, 0); // Black background for important rows
          doc.rect(15, y, 188, rowHeight, 'F');
          doc.setTextColor(255, 255, 255); // White text
        } else {
          doc.setFillColor(245, 245, 245); // Light gray background
          doc.rect(15, y, 188, rowHeight, 'F');
          doc.setTextColor(0, 0, 0); // Black text
        }
        
        // Draw borders
        doc.setLineWidth(0.3);
        doc.setDrawColor(0, 0, 0);
        doc.rect(15, y, 188, rowHeight);
        doc.line(140, y, 140, y + rowHeight); // Separator line
        
        // Set font
        doc.setFont(undefined, row.isBold ? 'bold' : 'normal');
        doc.setFontSize(10);
        
        // Label
        doc.text(row.label, 20, y + 5);
        
        // Value - CENTERED IN COLUMN
        doc.text(`Rs. ${row.value}`, 198, y + 5, { align: 'right' });

        y += rowHeight;
      });

      y += 15;

      // Terms & Conditions - REMOVED NOTES SECTION
      doc.setTextColor(0, 0, 0);
      doc.setFont(undefined, 'bold');
      doc.text('Terms & Conditions', 15, y);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(8);
      doc.text('1. Goods once sold will not be taken back.', 15, y + 8);
      doc.text('2. Interest @ 18% p.a. will be charged on delayed payment.', 15, y + 14);
      doc.text('3. Our responsibility ceases once the goods leave our premises.', 15, y + 20);

      // Signature - UPDATED COMPANY NAME
      doc.setFont(undefined, 'normal');
      doc.text('Authorised Signatory For', 160, y + 8);
      doc.setFont(undefined, 'bold');
      // Ensure business name fits on page by limiting text width and positioning
      const maxWidth = 50; // Increased maximum width for business name
      doc.text('R.K TEX FEB', 160, y + 16, { maxWidth: maxWidth, align: 'center' });
      // Save the PDF
      doc.save(`bill_${billData.billNumber}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
    }
  };

  return (
    <Container maxWidth="lg">
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
            <Typography variant="h5">Bills</Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/bills/create')}
            >
              Create New Bill
            </Button>
          </Box>
        </Grid>

        {/* Filters */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2, mb: 3 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3}>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <DatePicker
                    label="Start Date"
                    value={startDate}
                    onChange={setStartDate}
                    renderInput={(params) => <TextField {...params} fullWidth />}
                  />
                </LocalizationProvider>
              </Grid>
              <Grid item xs={12} md={3}>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <DatePicker
                    label="End Date"
                    value={endDate}
                    onChange={setEndDate}
                    renderInput={(params) => <TextField {...params} fullWidth />}
                  />
                </LocalizationProvider>
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  select
                  fullWidth
                  label="Bill Type"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  SelectProps={{
                    native: true,
                  }}
                >
                  <option value="all">All</option>
                  <option value="sale">Sales</option>
                  <option value="purchase">Purchases</option>
                </TextField>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Bills Table */}
        <Grid item xs={12}>
          <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ minWidth: 120 }}>Bill Number</TableCell>
                  <TableCell sx={{ minWidth: 100 }}>Date</TableCell>
                  <TableCell sx={{ minWidth: 150 }}>Customer</TableCell>
                  <TableCell sx={{ minWidth: 80 }}>Type</TableCell>
                  <TableCell sx={{ minWidth: 120, textAlign: 'right' }}>Total Amount</TableCell>
                  <TableCell sx={{ minWidth: 100 }}>Status</TableCell>
                  <TableCell sx={{ minWidth: 120 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {bills.map((bill) => (
                  <TableRow key={bill._id}>
                    <TableCell>{bill.billNumber}</TableCell>
                    <TableCell>
                      {new Date(bill.date).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{bill.customer.name}</TableCell>
                    <TableCell>
                      {bill.billType.charAt(0).toUpperCase() + bill.billType.slice(1)}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'right' }}>
                      ₹{Number(bill.totalAmount || 0).toFixed(2)}
                    </TableCell>
                    <TableCell>{bill.paymentStatus}</TableCell>
                    <TableCell>
                      <IconButton
                        color="primary"
                        onClick={() => handleExportPDF(bill)}
                      >
                        <PdfIcon />
                      </IconButton>
                      <IconButton
                        color="primary"
                        onClick={() => navigate(`/bills/edit/${bill._id}`)}
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        color="error"
                        onClick={() => handleDelete(bill._id)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>
      </Grid>
    </Container>
  );
}

export default Bills;