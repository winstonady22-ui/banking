'use client'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);

const DoughnutChart = ({ accounts }: DoughnutChartProps) => {
  const colors = ["#0747b6", "#2265d8", "#2f91fa"];
  const data = {
    datasets: [
      {
        label: "Bank accounts",
        data: accounts.map((account) => account.currentBalance),
        backgroundColor: accounts.map(
          (_, index) => colors[index % colors.length]
        ),
      },
    ],
    labels: accounts.map((account) => account.name),
  };

  return (
    <Doughnut
      data={data}
      options={{
        cutout: "60%",
        plugins: {
          legend: {
            display: false,
          },
        },
      }}
    />
  );
};

export default DoughnutChart