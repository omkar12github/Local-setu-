from django.db import migrations, models

# Frozen for historical migration replay.
DISTRICTS = ('Bokaro', 'Chatra', 'Deoghar', 'Dhanbad', 'Dumka', 'East Singhbhum', 'Garhwa', 'Giridih', 'Godda', 'Gumla', 'Hazaribagh', 'Jamtara', 'Khunti', 'Koderma', 'Latehar', 'Lohardaga', 'Pakur', 'Palamu', 'Ramgarh', 'Ranchi', 'Sahebganj', 'Saraikela Kharsawan', 'Simdega', 'West Singhbhum')
CHOICES = [(name, name) for name in DISTRICTS]


class Migration(migrations.Migration):
    dependencies = [("core", "0008_jobcategory_employerprofile_jobposting_jobreport_and_more")]
    operations = [
        migrations.RemoveConstraint(model_name="jobposting", name="job_valid_district"),
        migrations.AlterField(model_name="user", name="district",
            field=models.CharField(max_length=50, choices=CHOICES, blank=True)),
        migrations.AlterField(model_name="business", name="district",
            field=models.CharField(max_length=50, choices=CHOICES)),
        migrations.AlterField(model_name="jobposting", name="district",
            field=models.CharField(max_length=20, choices=CHOICES)),
        migrations.AlterField(model_name="jobseekerprofile", name="preferred_district",
            field=models.CharField(max_length=20, choices=CHOICES, blank=True, default="")),
        migrations.AddConstraint(model_name="jobposting", constraint=models.CheckConstraint(
            condition=models.Q(district__in=list(DISTRICTS)), name="job_valid_district")),
    ]
